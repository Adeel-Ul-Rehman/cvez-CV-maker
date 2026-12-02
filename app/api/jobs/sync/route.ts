import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { handleApiError, limitReached } from '@/lib/errors';
import { rateLimit } from '@/lib/rateLimit';
import { getOrInitPreferences, syncJobsForUser } from '@/lib/jobs/service';

export const dynamic = 'force-dynamic';

const syncBodySchema = z
  .object({
    sendEmail: z.boolean().optional(),
  })
  .optional();

export async function POST(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);

    // Prevent abuse: up to 8 manual live refreshes per 10 minutes per user
    const rl = rateLimit(`job-sync:${authUser.userId}`, 8, 10 * 60 * 1000);
    if (!rl.allowed) {
      throw limitReached(
        'Too many job refreshes. Please wait a minute before refreshing again.',
        'RATE_LIMITED'
      );
    }

    let sendEmailRequested = false;
    try {
      const rawBody = await req.json();
      const parsed = syncBodySchema.parse(rawBody);
      sendEmailRequested = Boolean(parsed?.sendEmail);
    } catch {
      // Allow empty POST body
    }

    const prefs = await getOrInitPreferences(authUser.userId);
    const shouldSendEmail =
      prefs.emailNotifications && (sendEmailRequested || prefs.frequency === 'instant');

    const result = await syncJobsForUser(authUser.userId, {
      sendEmail: shouldSendEmail,
      allowWhenDisabled: true,
    });

    return NextResponse.json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

