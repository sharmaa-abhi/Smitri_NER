import { NextResponse } from 'next/server';
import { getDbForUserAsync, upsertUserForUserAsync, User } from '@/lib/db';
import {
  clampNumber,
  resolveAuthenticatedUser,
  sanitizePhone,
  sanitizeText,
  unauthorizedResponse,
} from '@/lib/apiAuth';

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
      { user: db.users[0] || null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const principal = await resolveAuthenticatedUser();
    if (!principal) {
      return unauthorizedResponse();
    }

    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
    }

    // Strict allowlist of editable profile fields to prevent mass assignment
    const sanitized: Partial<User> = {};

    if (body.name !== undefined) {
      const name = sanitizeText(body.name, 80);
      if (name) sanitized.name = name;
    }
    if (body.age !== undefined) {
      sanitized.age = Math.round(clampNumber(body.age, 1, 120, 68));
    }
    if (body.city !== undefined) {
      sanitized.city = sanitizeText(body.city, 80);
    }
    if (body.doctorName !== undefined) {
      sanitized.doctorName = sanitizeText(body.doctorName, 80);
    }
    if (body.doctorPhone !== undefined) {
      sanitized.doctorPhone = sanitizePhone(body.doctorPhone);
    }
    if (body.caregiverRelation !== undefined) {
      sanitized.caregiverRelation = sanitizeText(body.caregiverRelation, 60);
    }
    if (body.emergencyName !== undefined) {
      const emergencyName = sanitizeText(body.emergencyName, 80);
      if (emergencyName) sanitized.emergencyName = emergencyName;
    }
    if (body.emergencyPhone !== undefined) {
      const emergencyPhone = sanitizePhone(body.emergencyPhone);
      if (emergencyPhone) sanitized.emergencyPhone = emergencyPhone;
    }
    if (body.preferredLanguage !== undefined) {
      const lang = sanitizeText(body.preferredLanguage, 40);
      if (lang) sanitized.preferredLanguage = lang;
    }
    if (body.difficultyLevel !== undefined) {
      sanitized.difficultyLevel = Math.round(clampNumber(body.difficultyLevel, 1, 5, 1));
    }
    if (body.dailyHydrationTarget !== undefined) {
      sanitized.dailyHydrationTarget = Math.round(clampNumber(body.dailyHydrationTarget, 1, 20, 6));
    }
    if (body.currentHydrationGlasses !== undefined) {
      sanitized.currentHydrationGlasses = Math.round(clampNumber(body.currentHydrationGlasses, 0, 20, 0));
    }

    const updated = await upsertUserForUserAsync(principal.userId, principal.email, sanitized);
    return NextResponse.json(
      { success: true, user: updated },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
