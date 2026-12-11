import fs from 'fs';
import path from 'path';
import { GameId } from '@/types/games';

export interface User {
  id: string;
  name: string;
  email: string;
  age: number;
  city?: string;
  doctorName?: string;
  doctorPhone?: string;
  caregiverRelation?: string;
  emergencyName: string;
  emergencyPhone: string;
  preferredLanguage: string;
  difficultyLevel: number; // 1 (Easy), 2 (Normal), 3 (Challenging)
  dailyHydrationTarget?: number;
  currentHydrationGlasses?: number;
}

export interface GameSession {
  id: string;
  userId: string;
  gameId: GameId;
  gameTitle: string;
  score: number;
  accuracy: number;
  responseTimeSec: number;
  mistakes: number;
  difficultyLevel: number;
  recommendedDifficulty: number;
  feedbackText: string;
  timestamp: string;
  realWorldScenario?: string;
}

export interface Reminder {
  id: string;
  userId: string;
  title: string;
  time: string;
  category: 'MEDICINE' | 'WATER' | 'EXERCISE' | 'DOCTOR' | 'CUSTOM';
  isCompleted: boolean;
  notes?: string;
  dosage?: string;
  priority?: 'HIGH' | 'ROUTINE';
}

export interface CaregiverAlert {
  id: string;
  userId: string;
  type: 'PERFORMANCE_DECLINE' | 'MISSED_MEDICATION' | 'EMERGENCY_TRIGGER';
  message: string;
  severity: 'HIGH' | 'MEDIUM' | 'INFO';
  date: string;
  isResolved: boolean;
}

export interface DatabaseSchema {
  users: User[];
  gameSessions: GameSession[];
  reminders: Reminder[];
  caregiverAlerts: CaregiverAlert[];
}

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'smriti_store.json');

// Initialize database with realistic demo data for Kamla Devi
export function getDb(): DatabaseSchema {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    const initialData: DatabaseSchema = {
      users: [
        {
          id: 'user_kamla',
          name: 'Kamla Devi',
          email: 'kamla.devi@example.com',
          age: 68,
          emergencyName: 'Rahul (Son / Caregiver)',
          emergencyPhone: '+91 98765 43210',
          preferredLanguage: 'English / Hindi',
          difficultyLevel: 1,
        }
      ],
      gameSessions: [
        {
          id: 's-1',
          userId: 'user_kamla',
          gameId: 'memory-match',
          gameTitle: 'Memory Match',
          score: 84,
          accuracy: 90,
          responseTimeSec: 18.2,
          mistakes: 1,
          difficultyLevel: 1,
          recommendedDifficulty: 2,
          feedbackText: "You are doing great! Let's try the next step.",
          timestamp: new Date(Date.now() - 6 * 86400000).toISOString(),
        },
        {
          id: 's-2',
          userId: 'user_kamla',
          gameId: 'sequence-memory',
          gameTitle: 'Sequence Memory',
          score: 79,
          accuracy: 82,
          responseTimeSec: 22.1,
          mistakes: 2,
          difficultyLevel: 1,
          recommendedDifficulty: 1,
          feedbackText: "Steady pace. Good focus on colors.",
          timestamp: new Date(Date.now() - 5 * 86400000).toISOString(),
        },
        {
          id: 's-3',
          userId: 'user_kamla',
          gameId: 'different-one',
          gameTitle: 'Find the Different One',
          score: 88,
          accuracy: 94,
          responseTimeSec: 14.5,
          mistakes: 1,
          difficultyLevel: 1,
          recommendedDifficulty: 2,
          feedbackText: "Quick observation! Excellent work.",
          timestamp: new Date(Date.now() - 4 * 86400000).toISOString(),
        },
        {
          id: 's-4',
          userId: 'user_kamla',
          gameId: 'memory-match',
          gameTitle: 'Memory Match',
          score: 75,
          accuracy: 80,
          responseTimeSec: 25.0,
          mistakes: 3,
          difficultyLevel: 2,
          recommendedDifficulty: 2,
          feedbackText: "Good attempt at level 2. Keep practicing!",
          timestamp: new Date(Date.now() - 3 * 86400000).toISOString(),
        },
        {
          id: 's-5',
          userId: 'user_kamla',
          gameId: 'sequence-memory',
          gameTitle: 'Sequence Memory',
          score: 71,
          accuracy: 75,
          responseTimeSec: 28.3,
          mistakes: 3,
          difficultyLevel: 2,
          recommendedDifficulty: 1,
          feedbackText: "Slight dip in sequence recall, adjusted to comfortable speed.",
          timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
        },
        {
          id: 's-6',
          userId: 'user_kamla',
          gameId: 'different-one',
          gameTitle: 'Find the Different One',
          score: 66,
          accuracy: 70,
          responseTimeSec: 31.0,
          mistakes: 4,
          difficultyLevel: 2,
          recommendedDifficulty: 1,
          feedbackText: "Take your time. Let's make this easier for comfortable viewing.",
          timestamp: new Date(Date.now() - 1 * 86400000).toISOString(),
        },
        {
          id: 's-7',
          userId: 'user_kamla',
          gameId: 'memory-match',
          gameTitle: 'Memory Match',
          score: 78,
          accuracy: 85,
          responseTimeSec: 20.4,
          mistakes: 2,
          difficultyLevel: 1,
          recommendedDifficulty: 1,
          feedbackText: "Nice recovery and calm focus today!",
          timestamp: new Date().toISOString(),
        }
      ],
      reminders: [
        {
          id: 'rem-1',
          userId: 'user_kamla',
          title: 'Morning Blood Pressure Medicine (Amlodipine 5mg)',
          time: '08:00 AM',
          category: 'MEDICINE',
          isCompleted: true,
          notes: 'Take after light breakfast with warm water'
        },
        {
          id: 'rem-2',
          userId: 'user_kamla',
          title: 'Hydration - Drink 1 Glass of Water',
          time: '11:30 AM',
          category: 'WATER',
          isCompleted: true,
          notes: 'Stay refreshed and active'
        },
        {
          id: 'rem-3',
          userId: 'user_kamla',
          title: 'Evening Walk / Gentle Joint Stretch',
          time: '05:30 PM',
          category: 'EXERCISE',
          isCompleted: false,
          notes: '15 minutes garden walk'
        },
        {
          id: 'rem-4',
          userId: 'user_kamla',
          title: 'Night Calcium & Vitamin D Tablet',
          time: '08:30 PM',
          category: 'MEDICINE',
          isCompleted: false,
          notes: 'Take after dinner'
        }
      ],
      caregiverAlerts: [
        {
          id: 'alert-1',
          userId: 'user_kamla',
          type: 'PERFORMANCE_DECLINE',
          message: 'Performance change detected: Average response time increased by 40% between Thursday and Saturday.',
          severity: 'MEDIUM',
          date: new Date(Date.now() - 1 * 86400000).toLocaleDateString(),
          isResolved: false
        }
      ]
    };

    fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2), 'utf-8');
    return initialData;
  }

  const stat = fs.statSync(DB_PATH);
  if (cachedDb && cachedMtime === stat.mtimeMs) {
    return cachedDb;
  }

  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  try {
    cachedDb = JSON.parse(raw);
    cachedMtime = stat.mtimeMs;
    return cachedDb!;
  } catch {
    return {
      users: [],
      gameSessions: [],
      reminders: [],
      caregiverAlerts: []
    };
  }
}

// Memory cache variables for O(1) database access
let cachedDb: DatabaseSchema | null = null;
let cachedMtime: number = 0;

export function saveDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  cachedDb = data;
  try {
    cachedMtime = fs.statSync(DB_PATH).mtimeMs;
  } catch {
    cachedMtime = Date.now();
  }
}

function buildDefaultUser(userId: string, seed?: Partial<User>): User {
  return {
    id: userId,
    name: seed?.name || (userId === 'user_kamla' ? 'Kamla Devi' : 'Member'),
    email: seed?.email || `${userId}@smitri.local`,
    age: seed?.age ?? 68,
    city: seed?.city,
    doctorName: seed?.doctorName,
    doctorPhone: seed?.doctorPhone,
    caregiverRelation: seed?.caregiverRelation,
    emergencyName: seed?.emergencyName || 'Caregiver',
    emergencyPhone: seed?.emergencyPhone || '+91 98765 43210',
    preferredLanguage: seed?.preferredLanguage || 'English',
    difficultyLevel: seed?.difficultyLevel ?? 1,
    dailyHydrationTarget: seed?.dailyHydrationTarget ?? 6,
    currentHydrationGlasses: seed?.currentHydrationGlasses ?? 0,
  };
}

/**
 * User-scoped cloud-first DB reader backed by PostgreSQL (via Prisma)
 * with transparent fallback to the local JSON store scoped to the caller.
 */
export async function getDbForUserAsync(
  userId: string,
  seedProfile?: Partial<User>
): Promise<DatabaseSchema> {
  try {
    const { prisma } = await import('@/lib/prisma');
    let dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { id: userId },
          { supabaseId: userId },
          ...(seedProfile?.email ? [{ email: seedProfile.email }] : []),
        ],
      },
    });

    if (!dbUser) {
      const defaults = buildDefaultUser(userId, seedProfile);
      dbUser = await prisma.user.create({
        data: {
          id: userId,
          name: defaults.name,
          email: defaults.email,
          age: defaults.age,
          emergencyName: defaults.emergencyName,
          emergencyPhone: defaults.emergencyPhone,
          preferredLanguage: defaults.preferredLanguage,
          difficultyLevel: defaults.difficultyLevel,
          dailyHydrationTarget: defaults.dailyHydrationTarget ?? 6,
          currentHydrationGlasses: defaults.currentHydrationGlasses ?? 0,
        },
      });
    }

    const [dbGames, dbReminders, dbAlerts] = await Promise.all([
      prisma.gameSession.findMany({
        where: { userId: dbUser.id },
        orderBy: { timestamp: 'asc' },
      }),
      prisma.reminder.findMany({
        where: { userId: dbUser.id },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.caregiverAlert.findMany({
        where: { userId: dbUser.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      users: [
        {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          age: dbUser.age,
          city: dbUser.city || undefined,
          doctorName: dbUser.doctorName || undefined,
          doctorPhone: dbUser.doctorPhone || undefined,
          caregiverRelation: dbUser.caregiverRelation || undefined,
          emergencyName: dbUser.emergencyName,
          emergencyPhone: dbUser.emergencyPhone,
          preferredLanguage: dbUser.preferredLanguage,
          difficultyLevel: dbUser.difficultyLevel,
          dailyHydrationTarget: dbUser.dailyHydrationTarget,
          currentHydrationGlasses: dbUser.currentHydrationGlasses,
        },
      ],
      gameSessions: dbGames.map((g) => ({
        id: g.id,
        userId: g.userId,
        gameId: g.gameId as any,
        gameTitle: g.gameTitle,
        score: g.score,
        accuracy: g.accuracy,
        responseTimeSec: g.responseTimeSec,
        mistakes: g.mistakes,
        difficultyLevel: g.difficultyLevel,
        recommendedDifficulty: g.recommendedDifficulty,
        feedbackText: g.feedbackText || '',
        timestamp: g.timestamp.toISOString(),
        realWorldScenario: g.realWorldScenario || undefined,
      })),
      reminders: dbReminders.map((r) => ({
        id: r.id,
        userId: r.userId,
        title: r.title,
        time: r.time,
        category: r.category as any,
        isCompleted: r.isCompleted,
        notes: r.notes || undefined,
        dosage: r.dosage || undefined,
        priority: (r.priority as any) || 'ROUTINE',
      })),
      caregiverAlerts: dbAlerts.map((a) => ({
        id: a.id,
        userId: a.userId,
        type: a.type as any,
        message: a.message,
        severity: a.severity as any,
        date: a.date,
        isResolved: a.isResolved,
      })),
    };
  } catch (err) {
    console.warn('Prisma cloud database read failed, falling back to local store:', err);
  }

  const localDb = getDb();
  let localUser = localDb.users.find(
    (u) => u.id === userId || (seedProfile?.email && u.email === seedProfile.email)
  );
  if (!localUser) {
    localUser = buildDefaultUser(userId, seedProfile);
    localDb.users.push(localUser);
    saveDb(localDb);
  }

  return {
    users: [localUser],
    gameSessions: localDb.gameSessions.filter((g) => g.userId === localUser!.id),
    reminders: localDb.reminders.filter((r) => r.userId === localUser!.id),
    caregiverAlerts: localDb.caregiverAlerts.filter((a) => a.userId === localUser!.id),
  };
}

/**
 * Legacy helper retained for scripts; scopes to first user if no userId given.
 */
export async function getDbAsync(): Promise<DatabaseSchema> {
  return getDbForUserAsync('user_kamla');
}

export async function upsertUserForUserAsync(
  userId: string,
  authEmail: string | undefined,
  userData: Partial<User>
): Promise<User> {
  const localDb = getDb();
  const idx = localDb.users.findIndex((u) => u.id === userId);
  const baseUser = idx >= 0 ? localDb.users[idx] : buildDefaultUser(userId, { email: authEmail });

  const updatedUser: User = {
    ...baseUser,
    ...userData,
    id: baseUser.id,
    email: authEmail || baseUser.email,
  };

  if (idx >= 0) {
    localDb.users[idx] = updatedUser;
  } else {
    localDb.users.push(updatedUser);
  }
  saveDb(localDb);

  try {
    const { prisma } = await import('@/lib/prisma');
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { id: userId },
          { supabaseId: userId },
          ...(updatedUser.email ? [{ email: updatedUser.email }] : []),
        ],
      },
    });

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          name: updatedUser.name,
          age: updatedUser.age,
          city: updatedUser.city,
          doctorName: updatedUser.doctorName,
          doctorPhone: updatedUser.doctorPhone,
          caregiverRelation: updatedUser.caregiverRelation,
          emergencyName: updatedUser.emergencyName,
          emergencyPhone: updatedUser.emergencyPhone,
          preferredLanguage: updatedUser.preferredLanguage,
          difficultyLevel: updatedUser.difficultyLevel,
          dailyHydrationTarget: updatedUser.dailyHydrationTarget,
          currentHydrationGlasses: updatedUser.currentHydrationGlasses,
        },
      });
    } else {
      await prisma.user.create({
        data: {
          id: userId,
          name: updatedUser.name,
          email: updatedUser.email || `${userId}@smitri.local`,
          age: updatedUser.age,
          city: updatedUser.city,
          doctorName: updatedUser.doctorName,
          doctorPhone: updatedUser.doctorPhone,
          caregiverRelation: updatedUser.caregiverRelation,
          emergencyName: updatedUser.emergencyName,
          emergencyPhone: updatedUser.emergencyPhone,
          preferredLanguage: updatedUser.preferredLanguage,
          difficultyLevel: updatedUser.difficultyLevel,
          dailyHydrationTarget: updatedUser.dailyHydrationTarget || 6,
          currentHydrationGlasses: updatedUser.currentHydrationGlasses || 0,
        },
      });
    }
  } catch (err) {
    console.warn('Prisma cloud user sync failed, saved locally:', err);
  }

  return updatedUser;
}

export async function upsertUserAsync(userData: Partial<User>): Promise<User> {
  return upsertUserForUserAsync(userData.id || 'user_kamla', userData.email, userData);
}

export async function addGameSessionAsync(session: GameSession): Promise<void> {
  const localDb = getDb();
  localDb.gameSessions.push(session);
  saveDb(localDb);

  try {
    const { prisma } = await import('@/lib/prisma');
    let user = await prisma.user.findFirst({
      where: { OR: [{ id: session.userId }, { supabaseId: session.userId }] },
    });
    if (!user) {
      const defaults = buildDefaultUser(session.userId);
      user = await prisma.user.create({
        data: {
          id: session.userId,
          name: defaults.name,
          email: defaults.email,
          age: defaults.age,
          emergencyName: defaults.emergencyName,
          emergencyPhone: defaults.emergencyPhone,
          preferredLanguage: defaults.preferredLanguage,
          difficultyLevel: defaults.difficultyLevel,
        },
      });
    }

    await prisma.gameSession.create({
      data: {
        id: session.id,
        userId: user.id,
        gameId: session.gameId,
        gameTitle: session.gameTitle,
        score: session.score,
        accuracy: session.accuracy,
        responseTimeSec: session.responseTimeSec,
        mistakes: session.mistakes,
        difficultyLevel: session.difficultyLevel,
        recommendedDifficulty: session.recommendedDifficulty,
        feedbackText: session.feedbackText,
        realWorldScenario: session.realWorldScenario,
        timestamp: new Date(session.timestamp),
      },
    });

    if (session.recommendedDifficulty) {
      await prisma.user.update({
        where: { id: user.id },
        data: { difficultyLevel: session.recommendedDifficulty },
      });
    }
  } catch (err) {
    console.warn('Prisma game session sync failed, saved locally:', err);
  }
}

export async function addReminderAsync(reminder: Reminder): Promise<void> {
  const localDb = getDb();
  localDb.reminders.push(reminder);
  saveDb(localDb);

  try {
    const { prisma } = await import('@/lib/prisma');
    let user = await prisma.user.findFirst({
      where: { OR: [{ id: reminder.userId }, { supabaseId: reminder.userId }] },
    });
    if (!user) {
      const defaults = buildDefaultUser(reminder.userId);
      user = await prisma.user.create({
        data: {
          id: reminder.userId,
          name: defaults.name,
          email: defaults.email,
          age: defaults.age,
          emergencyName: defaults.emergencyName,
          emergencyPhone: defaults.emergencyPhone,
          preferredLanguage: defaults.preferredLanguage,
          difficultyLevel: defaults.difficultyLevel,
        },
      });
    }

    await prisma.reminder.create({
      data: {
        id: reminder.id,
        userId: user.id,
        title: reminder.title,
        time: reminder.time,
        category: reminder.category,
        isCompleted: reminder.isCompleted,
        notes: reminder.notes,
        dosage: reminder.dosage,
        priority: reminder.priority || 'ROUTINE',
      },
    });
  } catch (err) {
    console.warn('Prisma reminder sync failed, saved locally:', err);
  }
}

export async function updateReminderStatusForUserAsync(
  id: string,
  userId: string,
  isCompleted: boolean
): Promise<Reminder | null> {
  const localDb = getDb();
  const reminder = localDb.reminders.find((r) => r.id === id && r.userId === userId);
  if (reminder) {
    reminder.isCompleted = isCompleted;
    saveDb(localDb);
  }

  let prismaUpdated = false;
  try {
    const { prisma } = await import('@/lib/prisma');
    const user = await prisma.user.findFirst({
      where: { OR: [{ id: userId }, { supabaseId: userId }] },
    });
    const resolvedUserId = user?.id || userId;
    const result = await prisma.reminder.updateMany({
      where: { id, userId: resolvedUserId },
      data: { isCompleted },
    });
    prismaUpdated = result.count > 0;
  } catch (err) {
    console.warn('Prisma reminder update sync failed, updated locally:', err);
  }

  if (reminder) return reminder;
  if (prismaUpdated) {
    return {
      id,
      userId,
      title: '',
      time: '',
      category: 'CUSTOM',
      isCompleted,
    };
  }
  return null;
}

export async function updateReminderStatusAsync(id: string, isCompleted: boolean): Promise<void> {
  const localDb = getDb();
  const reminder = localDb.reminders.find((r) => r.id === id);
  if (reminder) {
    reminder.isCompleted = isCompleted;
    saveDb(localDb);
  }

  try {
    const { prisma } = await import('@/lib/prisma');
    await prisma.reminder.update({
      where: { id },
      data: { isCompleted },
    });
  } catch (err) {
    console.warn('Prisma reminder update sync failed, updated locally:', err);
  }
}

export async function addCaregiverAlertAsync(alert: CaregiverAlert): Promise<void> {
  const localDb = getDb();
  localDb.caregiverAlerts.unshift(alert);
  saveDb(localDb);

  try {
    const { prisma } = await import('@/lib/prisma');
    let user = await prisma.user.findFirst({
      where: { OR: [{ id: alert.userId }, { supabaseId: alert.userId }] },
    });
    if (!user) {
      const defaults = buildDefaultUser(alert.userId);
      user = await prisma.user.create({
        data: {
          id: alert.userId,
          name: defaults.name,
          email: defaults.email,
          age: defaults.age,
          emergencyName: defaults.emergencyName,
          emergencyPhone: defaults.emergencyPhone,
          preferredLanguage: defaults.preferredLanguage,
          difficultyLevel: defaults.difficultyLevel,
        },
      });
    }

    await prisma.caregiverAlert.create({
      data: {
        id: alert.id,
        userId: user.id,
        type: alert.type,
        message: alert.message,
        severity: alert.severity,
        date: alert.date,
        isResolved: alert.isResolved,
      },
    });
  } catch (err) {
    console.warn('Prisma alert sync failed, saved locally:', err);
  }
}
