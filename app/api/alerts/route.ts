import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDbForUserAsync, addCaregiverAlertAsync, CaregiverAlert } from '@/lib/db';
import { dispatchCaregiverAlert, CaregiverAlertPayload } from '@/lib/alerts';
import {
  parseJsonObject,
  resolveAuthenticatedUser,
  sanitizePhone,
  sanitizeText,
  unauthorizedResponse,
} from '@/lib/apiAuth';

const ALLOWED_ALERT_TYPES = new Set<CaregiverAlertPayload['alertType']>([
  'MISSED_MEDICINE',
  'SUSTAINED_DECLINE',
  'SOS_EMERGENCY',
  'TEST_ALERT',
]);

const ALLOWED_SEVERITIES = new Set<CaregiverAlertPayload['severity']>([
  'HIGH',
  'MEDIUM',
  'INFO',
]);

export async function POST(req: Request) {
  try {
    const principal = await resolveAuthenticatedUser();
    if (!principal) {
      return unauthorizedResponse();
    }

    const body = await parseJsonObject(req);
    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
    }
    const db = await getDbForUserAsync(principal.userId, {
      email: principal.email,
      name: principal.name,
    });
    const user = db.users[0] || {
      id: principal.userId,
      name: principal.name || 'Member',
      emergencyPhone: '+91 98765 43210',
    };

    const rawAlertType = body?.alertType;
    const alertType: CaregiverAlertPayload['alertType'] = ALLOWED_ALERT_TYPES.has(rawAlertType)
      ? rawAlertType
      : 'TEST_ALERT';
    const severity: CaregiverAlertPayload['severity'] = ALLOWED_SEVERITIES.has(body?.severity)
      ? body.severity
      : 'MEDIUM';

    const payload: CaregiverAlertPayload = {
      alertType,
      patientName: sanitizeText(body?.patientName, 80) || user.name,
      caregiverPhone: sanitizePhone(body?.caregiverPhone) || user.emergencyPhone,
      details: sanitizeText(body?.details, 300) || 'Automated caregiver notification check.',
      severity,
    };

    const dispatchResults = await dispatchCaregiverAlert(payload);

    const newAlert: CaregiverAlert = {
      id: `alert-${Date.now()}-${randomUUID().slice(0, 8)}`,
      userId: user.id,
      type:
        payload.alertType === 'MISSED_MEDICINE'
          ? 'MISSED_MEDICATION'
          : payload.alertType === 'SOS_EMERGENCY'
          ? 'EMERGENCY_TRIGGER'
          : 'PERFORMANCE_DECLINE',
      message: payload.details,
      severity: payload.severity,
      date: new Date().toLocaleDateString(),
      isResolved: false,
    };

    await addCaregiverAlertAsync(newAlert);

    return NextResponse.json({
      success: true,
      alert: newAlert,
      dispatchResults,
      message: 'Caregiver multi-channel alert dispatched successfully',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to dispatch caregiver alert' }, { status: 500 });
  }
}
