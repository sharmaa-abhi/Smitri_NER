import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getDbForUserAsync,
  addReminderAsync,
  updateReminderStatusForUserAsync,
  Reminder,
} from '@/lib/db';
import {
  parseJsonObject,
  resolveAuthenticatedUser,
  sanitizeText,
  unauthorizedResponse,
} from '@/lib/apiAuth';

const ALLOWED_CATEGORIES = new Set<Reminder['category']>([
  'MEDICINE',
  'WATER',
  'EXERCISE',
  'DOCTOR',
  'CUSTOM',
]);

const ALLOWED_PRIORITIES = new Set<'HIGH' | 'ROUTINE'>(['HIGH', 'ROUTINE']);

export async function GET() {
  try {
    const principal = await resolveAuthenticatedUser();
    if (!principal) {
      return unauthorizedResponse();
    }

    const db = await getDbForUserAsync(principal.userId, {
      email: principal.email,
      name: principal.name,
    });
    return NextResponse.json(
      { reminders: db.reminders },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to load reminders' }, { status: 500 });
  }
}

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
    const title = sanitizeText(body.title, 140);
    const time = sanitizeText(body.time, 32);
    const notes = sanitizeText(body.notes, 280);
    const dosage = sanitizeText(body.dosage, 80);
    const category = ALLOWED_CATEGORIES.has(body.category) ? body.category : 'MEDICINE';
    const priority = ALLOWED_PRIORITIES.has(body.priority) ? body.priority : 'ROUTINE';

    if (!title || !time) {
      return NextResponse.json({ error: 'Title and time are required' }, { status: 400 });
    }

    const db = await getDbForUserAsync(principal.userId, {
      email: principal.email,
      name: principal.name,
    });
    const resolvedUserId = db.users[0]?.id || principal.userId;

    const newReminder: Reminder = {
      id: `rem-${Date.now()}-${randomUUID().slice(0, 8)}`,
      userId: resolvedUserId,
      title,
      time,
      category,
      isCompleted: false,
      notes,
      dosage,
      priority,
    };

    await addReminderAsync(newReminder);

    return NextResponse.json({ success: true, reminder: newReminder });
  } catch {
    return NextResponse.json({ error: 'Failed to add reminder' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const principal = await resolveAuthenticatedUser();
    if (!principal) {
      return unauthorizedResponse();
    }

    const body = await parseJsonObject(req);
    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
    }
    const id = sanitizeText(body.id, 100);
    const isCompleted = body.isCompleted;

    if (!id || typeof isCompleted !== 'boolean') {
      return NextResponse.json({ error: 'Valid reminder id and isCompleted boolean are required' }, { status: 400 });
    }

    const db = await getDbForUserAsync(principal.userId, {
      email: principal.email,
      name: principal.name,
    });
    const resolvedUserId = db.users[0]?.id || principal.userId;

    const updated = await updateReminderStatusForUserAsync(id, resolvedUserId, isCompleted);
    if (!updated) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, reminder: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update reminder' }, { status: 500 });
  }
}
