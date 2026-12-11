import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { createClient as createSupabaseServerClient } from '@/lib/server';

export interface AuthenticatedPrincipal {
  userId: string;
  email?: string;
  name?: string;
  provider: 'clerk' | 'supabase' | 'demo';
  isDemo: boolean;
}

const VALID_GAME_IDS = new Set([
  'memory-match',
  'sequence-memory',
  'different-one',
  'grocery-basket',
  'number-trail',
  'pattern-match',
  'sound-word-match',
  'clock-reading',
  'rhyme-completion',
  'routine-timeline',
  'currency-calc',
  'color-stroop',
]);

export function isValidGameId(gameId: unknown): gameId is string {
  return typeof gameId === 'string' && VALID_GAME_IDS.has(gameId);
}

export function sanitizeText(value: unknown, maxLength = 240): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLength);
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function sanitizePhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/[^+\d\s()-]/g, '').trim().slice(0, 24);
  return cleaned;
}

export function unauthorizedResponse() {
  return NextResponse.json(
    { error: 'Authentication required' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function parseJsonObject(
  req: Request
): Promise<Record<string, any> | null> {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return null;
    }
    return body as Record<string, any>;
  } catch {
    return null;
  }
}

/**
 * Resolves the authenticated caller on the server.
 * Priority:
 * 1. Clerk session (`auth()`)
 * 2. Supabase verified user (`supabase.auth.getUser()`)
 * 3. Explicit opt-in demo fallback ONLY when `ENABLE_DEMO_FALLBACK === 'true'`
 */
export async function resolveAuthenticatedUser(): Promise<AuthenticatedPrincipal | null> {
  try {
    const clerkAuth = await auth();
    if (clerkAuth?.userId) {
      let email: string | undefined;
      let name: string | undefined;
      try {
        const clerkUser = await currentUser();
        email = clerkUser?.primaryEmailAddress?.emailAddress;
        name =
          clerkUser?.fullName ||
          [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ') ||
          clerkUser?.firstName ||
          clerkUser?.username ||
          undefined;
      } catch {
        // Proceed with userId even if full Clerk profile fetch fails
      }
      return {
        userId: clerkAuth.userId,
        email,
        name,
        provider: 'clerk',
        isDemo: false,
      };
    }
  } catch {
    // Clerk unavailable or unconfigured in this request context
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.id) {
        const meta = user.user_metadata || {};
        return {
          userId: user.id,
          email: user.email || undefined,
          name: typeof meta.name === 'string' ? meta.name : undefined,
          provider: 'supabase',
          isDemo: false,
        };
      }
    }
  } catch {
    // Supabase session unavailable
  }

  if (process.env.ENABLE_DEMO_FALLBACK === 'true') {
    return {
      userId: 'user_kamla',
      email: 'kamla.devi@example.com',
      name: 'Kamla Devi',
      provider: 'demo',
      isDemo: true,
    };
  }

  return null;
}
