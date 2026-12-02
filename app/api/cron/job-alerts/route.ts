import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { env } from '@/lib/env';
import { sql } from '@/lib/db';
import { syncJobsForUser } from '@/lib/jobs/service';
import { unauthorized, handleApiError } from '@/lib/errors';

export const dynamic = 'force-dynamic';

function isAuthorizedCron(req: NextRequest): boolean {
  const configuredSecret = env.CRON_SECRET;
  const authHeader = req.headers.get('authorization') || '';
  const expectedBearer = configuredSecret ? `Bearer ${configuredSecret}` : '';

  if (configuredSecret) {
    if (!authHeader) return false;
    const a = Buffer.from(authHeader);
    const b = Buffer.from(expectedBearer);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  // Allow local development without CRON_SECRET, deny unconfigured production
  return process.env.NODE_ENV !== 'production';
}

export async function GET(req: NextRequest) {
  try {
    if (!isAuthorizedCron(req)) {
      throw unauthorized('Invalid cron authorization', 'CRON_UNAUTHORIZED');
    }

    const activePrefs = await sql`
      SELECT user_id, email_notifications, frequency, last_emailed_at
      FROM job_alert_preferences
      WHERE enabled = TRUE
      ORDER BY last_fetched_at ASC NULLS FIRST
      LIMIT 40;
    `;

    let processed = 0;
    let totalNewJobs = 0;
    let totalEmails = 0;

    const nowMs = Date.now();
    const DAILY_INTERVAL_MS = 20 * 60 * 60 * 1000;

    for (const row of activePrefs) {
      const lastEmailedMs = row.last_emailed_at ? new Date(row.last_emailed_at).getTime() : 0;
      const emailDue =
        Boolean(row.email_notifications) &&
        (row.frequency === 'instant' || nowMs - lastEmailedMs >= DAILY_INTERVAL_MS);

      try {
        const res = await syncJobsForUser(String(row.user_id), {
          sendEmail: emailDue,
        });
        processed += 1;
        totalNewJobs += res.newCount;
        if (res.emailedCount > 0) totalEmails += 1;
      } catch (err) {
        console.error(`[CRON job-alerts] Failed for user ${row.user_id}:`, err);
      }
    }

    return NextResponse.json({
      ok: true,
      data: {
        processedUsers: processed,
        newMatchedJobs: totalNewJobs,
        emailsDispatched: totalEmails,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

