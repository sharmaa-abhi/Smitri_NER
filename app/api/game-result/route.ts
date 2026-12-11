import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getDbForUserAsync,
  addGameSessionAsync,
  addCaregiverAlertAsync,
  GameSession,
  CaregiverAlert,
} from '@/lib/db';
import { evaluateCognitivePerformance, analyzeSustainedDecline } from '@/lib/scoring';
import {
  clampNumber,
  isValidGameId,
  parseJsonObject,
  resolveAuthenticatedUser,
  sanitizeText,
  unauthorizedResponse,
} from '@/lib/apiAuth';
import { GameId } from '@/types/games';

const GAME_TITLES_MAP: Record<string, string> = {
  'memory-match': 'Memory Match',
  'sequence-memory': 'Sequence Memory',
  'different-one': 'Find the Different One',
  'grocery-basket': 'Grocery Basket Recall',
  'number-trail': 'Number Trail',
  'pattern-match': 'Matrix Pattern Recall',
  'sound-word-match': 'Daily Word & Sound Match',
  'clock-reading': 'Clock Face Match',
  'rhyme-completion': 'Rhyme & Word Completion',
  'routine-timeline': 'Daily Routine Timeline',
  'currency-calc': 'Rupee Tally & Market Math',
  'color-stroop': 'Color & Word Reflex',
};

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
    const rawGameId = body.gameId;
    if (!isValidGameId(rawGameId)) {
      return NextResponse.json({ error: 'Invalid gameId' }, { status: 400 });
    }

    const accuracy = clampNumber(body?.accuracy, 0, 100, 0);
    const responseTimeSec = clampNumber(body?.responseTimeSec, 0.1, 3600, 20);
    const expectedTimeSec = clampNumber(body?.expectedTimeSec, 1, 3600, 20);
    const mistakes = Math.round(clampNumber(body?.mistakes, 0, 500, 0));
    const totalAttempts = Math.round(clampNumber(body?.totalAttempts, 1, 1000, mistakes + 4));
    const currentDifficulty = Math.round(clampNumber(body?.currentDifficulty, 1, 5, 1));
    const safeTitle = sanitizeText(body?.gameTitle, 80) || GAME_TITLES_MAP[rawGameId] || 'Cognitive Quest';

    const evaluation = evaluateCognitivePerformance({
      accuracyPercent: accuracy,
      responseTimeSec,
      expectedTimeSec,
      mistakes,
      totalAttempts,
      currentDifficulty,
    });

    const db = await getDbForUserAsync(principal.userId, {
      email: principal.email,
      name: principal.name,
    });
    const userId = db.users[0]?.id || principal.userId;

    const newSession: GameSession = {
      id: `s-${Date.now()}-${randomUUID().slice(0, 8)}`,
      userId,
      gameId: rawGameId as GameId,
      gameTitle: safeTitle,
      score: evaluation.score,
      accuracy,
      responseTimeSec,
      mistakes,
      difficultyLevel: currentDifficulty,
      recommendedDifficulty: evaluation.recommendedDifficulty,
      feedbackText: evaluation.feedback,
      timestamp: new Date().toISOString(),
    };

    await addGameSessionAsync(newSession);

    const recentScores: number[] = [];
    for (let i = db.gameSessions.length - 1; i >= 0 && recentScores.length < 2; i--) {
      if (db.gameSessions[i].userId === userId) {
        recentScores.unshift(db.gameSessions[i].score);
      }
    }
    recentScores.push(newSession.score);

    const declineAnalysis = analyzeSustainedDecline(recentScores);
    if (declineAnalysis.hasDecline) {
      const alert: CaregiverAlert = {
        id: `alert-${Date.now()}-${randomUUID().slice(0, 8)}`,
        userId,
        type: 'PERFORMANCE_DECLINE',
        message: declineAnalysis.explanation,
        severity: 'MEDIUM',
        date: new Date().toLocaleDateString(),
        isResolved: false,
      };
      await addCaregiverAlertAsync(alert);
    }

    return NextResponse.json({
      success: true,
      session: newSession,
      evaluation,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to record game session' }, { status: 500 });
  }
}
