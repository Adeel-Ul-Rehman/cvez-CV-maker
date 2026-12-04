import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { handleApiError } from '@/lib/errors';
import {
  getOrInitPreferences,
  syncJobsForUser,
  updatePreferencesForUser,
} from '@/lib/jobs/service';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

const preferencesPatchSchema = z.object({
  enabled: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  inAppNotifications: z.boolean().optional(),
  activeCvId: z.string().uuid().nullable().optional(),
  cvSource: z.enum(['library', 'uploaded']).optional(),
  frequency: z.enum(['instant', 'daily']).optional(),
  workScope: z.enum(['local', 'national', 'international']).optional(),
  openToRelocate: z.boolean().optional(),
  openToRemote: z.boolean().optional(),
  minMatchScore: z.number().int().min(40).max(95).optional(),
  preferredLocation: z.string().max(120).nullable().optional(),
  preferredRole: z.string().max(140).nullable().optional(),
  remoteOnly: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const preferences = await getOrInitPreferences(authUser.userId);
    return NextResponse.json({
      ok: true,
      data: { preferences },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const body = await req.json();
    const parsed = preferencesPatchSchema.parse(body);

    const previous = await getOrInitPreferences(authUser.userId);
    const preferences = await updatePreferencesForUser(authUser.userId, parsed);

    let syncSummary: {
      syncedCount: number;
      newCount: number;
      emailedCount: number;
      dailyCapReached?: boolean;
    } | null = null;

    const justEnabled = !previous.enabled && preferences.enabled;
    const targetingChanged =
      preferences.enabled &&
      (parsed.activeCvId !== previous.activeCvId ||
        parsed.cvSource !== previous.cvSource ||
        parsed.workScope !== previous.workScope ||
        parsed.openToRemote !== previous.openToRemote ||
        parsed.openToRelocate !== previous.openToRelocate);

    if (justEnabled || targetingChanged) {
      const existingCount = await sql`
        SELECT COUNT(*)::int AS cnt FROM matched_jobs WHERE user_id = ${authUser.userId} AND is_deleted = FALSE;
      `;
      if (Number(existingCount[0]?.cnt || 0) === 0 || targetingChanged) {
        const res = await syncJobsForUser(authUser.userId, {
          sendEmail: preferences.emailNotifications && preferences.frequency === 'instant',
        });
        syncSummary = {
          syncedCount: res.syncedCount,
          newCount: res.newCount,
          emailedCount: res.emailedCount,
          dailyCapReached: res.dailyCapReached,
        };
      }
    }

    return NextResponse.json({
      ok: true,
      data: {
        preferences,
        syncSummary,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
