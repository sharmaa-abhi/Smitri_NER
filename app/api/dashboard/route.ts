import { NextResponse } from 'next/server';
import { getDbForUserAsync } from '@/lib/db';
import { buildUserExperienceProfile } from '@/lib/experienceEngine';
import { resolveAuthenticatedUser, unauthorizedResponse } from '@/lib/apiAuth';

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
    const user = db.users[0] || null;
    const experienceProfile = buildUserExperienceProfile(db.gameSessions || [], user);

    return NextResponse.json(
      {
        user,
        gameSessions: db.gameSessions,
        reminders: db.reminders,
        caregiverAlerts: db.caregiverAlerts,
        experienceProfile,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}
