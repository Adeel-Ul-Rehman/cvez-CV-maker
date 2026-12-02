import { sql } from '@/lib/db';
import { extractCvJobProfile, scoreJobsForProfile } from './matcher';
import { fetchJobsForProfile } from './fetcher';
import { sendJobAlertEmail } from '@/lib/email';
import type {
  ExtractedCvProfile,
  JobAlertFrequency,
  JobAlertPreferencesDto,
  MatchedJobDto,
  UserNotificationDto,
} from './types';

function mapPrefRow(row: any, userId: string): JobAlertPreferencesDto {
  if (!row) {
    return {
      userId,
      enabled: false,
      emailNotifications: true,
      inAppNotifications: true,
      activeCvId: null,
      frequency: 'daily',
      preferredLocation: null,
      preferredRole: null,
      remoteOnly: false,
      lastFetchedAt: null,
      lastEmailedAt: null,
    };
  }
  return {
    userId: String(row.user_id),
    enabled: Boolean(row.enabled),
    emailNotifications: Boolean(row.email_notifications),
    inAppNotifications: Boolean(row.in_app_notifications),
    activeCvId: row.active_cv_id ? String(row.active_cv_id) : null,
    frequency: row.frequency === 'instant' ? 'instant' : 'daily',
    preferredLocation: row.preferred_location ?? null,
    preferredRole: row.preferred_role ?? null,
    remoteOnly: Boolean(row.remote_only),
    lastFetchedAt: row.last_fetched_at ? new Date(row.last_fetched_at).toISOString() : null,
    lastEmailedAt: row.last_emailed_at ? new Date(row.last_emailed_at).toISOString() : null,
  };
}

function mapJobRow(row: any): MatchedJobDto {
  return {
    id: String(row.id),
    cvId: row.cv_id ? String(row.cv_id) : null,
    externalId: String(row.external_id),
    source: String(row.source),
    title: String(row.title),
    company: String(row.company),
    location: String(row.location),
    isRemote: Boolean(row.is_remote),
    jobType: row.job_type ?? null,
    salary: row.salary ?? null,
    description: String(row.description || ''),
    applyUrl: String(row.apply_url),
    companyLogo: row.company_logo ?? null,
    tags: Array.isArray(row.tags) ? row.tags : [],
    matchedSkills: Array.isArray(row.matched_skills) ? row.matched_skills : [],
    matchScore: Number(row.match_score || 0),
    matchReason: row.match_reason ?? null,
    isRead: Boolean(row.is_read),
    isSaved: Boolean(row.is_saved),
    postedAt: row.posted_at ? new Date(row.posted_at).toISOString() : new Date().toISOString(),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapNotificationRow(row: any): UserNotificationDto {
  return {
    id: String(row.id),
    type: String(row.type),
    title: String(row.title),
    message: String(row.message),
    actionUrl: row.action_url ?? null,
    jobId: row.job_id ? String(row.job_id) : null,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

export async function getOrInitPreferences(userId: string): Promise<JobAlertPreferencesDto> {
  const existing = await sql`
    SELECT * FROM job_alert_preferences WHERE user_id = ${userId} LIMIT 1;
  `;
  if (existing.length > 0) {
    return mapPrefRow(existing[0], userId);
  }

  // Pick user's most recently updated CV as initial default active_cv_id if any exists
  const latestCv = await sql`
    SELECT id FROM cvs WHERE user_id = ${userId} ORDER BY updated_at DESC LIMIT 1;
  `;
  const defaultCvId = latestCv[0]?.id || null;

  const inserted = await sql`
    INSERT INTO job_alert_preferences (user_id, active_cv_id)
    VALUES (${userId}, ${defaultCvId})
    ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
    RETURNING *;
  `;
  return mapPrefRow(inserted[0], userId);
}

export async function resolveActiveCvForUser(
  userId: string,
  requestedCvId?: string | null
): Promise<{ id: string; title: string; data: Record<string, any> } | null> {
  if (requestedCvId) {
    const rows = await sql`
      SELECT id, title, data FROM cvs WHERE id = ${requestedCvId} AND user_id = ${userId} LIMIT 1;
    `;
    if (rows[0]) {
      return {
        id: String(rows[0].id),
        title: String(rows[0].title || 'Untitled CV'),
        data: (rows[0].data || {}) as Record<string, any>,
      };
    }
  }

  const latest = await sql`
    SELECT id, title, data FROM cvs WHERE user_id = ${userId} ORDER BY updated_at DESC LIMIT 1;
  `;
  if (!latest[0]) return null;
  return {
    id: String(latest[0].id),
    title: String(latest[0].title || 'Untitled CV'),
    data: (latest[0].data || {}) as Record<string, any>,
  };
}

export interface UpdatePreferencesInput {
  enabled?: boolean;
  emailNotifications?: boolean;
  inAppNotifications?: boolean;
  activeCvId?: string | null;
  frequency?: JobAlertFrequency;
  preferredLocation?: string | null;
  preferredRole?: string | null;
  remoteOnly?: boolean;
}

export async function updatePreferencesForUser(
  userId: string,
  patch: UpdatePreferencesInput
): Promise<JobAlertPreferencesDto> {
  const current = await getOrInitPreferences(userId);

  let nextActiveCvId = patch.activeCvId !== undefined ? patch.activeCvId : current.activeCvId;
  if (nextActiveCvId) {
    const owned = await sql`
      SELECT id FROM cvs WHERE id = ${nextActiveCvId} AND user_id = ${userId} LIMIT 1;
    `;
    if (owned.length === 0) {
      const latest = await sql`
        SELECT id FROM cvs WHERE user_id = ${userId} ORDER BY updated_at DESC LIMIT 1;
      `;
      nextActiveCvId = latest[0]?.id ? String(latest[0].id) : null;
    }
  } else {
    const latest = await sql`
      SELECT id FROM cvs WHERE user_id = ${userId} ORDER BY updated_at DESC LIMIT 1;
    `;
    nextActiveCvId = latest[0]?.id ? String(latest[0].id) : null;
  }

  const nextEnabled = patch.enabled !== undefined ? patch.enabled : current.enabled;
  const nextEmail = patch.emailNotifications !== undefined ? patch.emailNotifications : current.emailNotifications;
  const nextInApp = patch.inAppNotifications !== undefined ? patch.inAppNotifications : current.inAppNotifications;
  const nextFreq = patch.frequency !== undefined ? patch.frequency : current.frequency;
  const nextLoc =
    patch.preferredLocation !== undefined ? patch.preferredLocation?.trim() || null : current.preferredLocation;
  const nextRole =
    patch.preferredRole !== undefined ? patch.preferredRole?.trim() || null : current.preferredRole;
  const nextRemoteOnly = patch.remoteOnly !== undefined ? patch.remoteOnly : current.remoteOnly;

  const updated = await sql`
    UPDATE job_alert_preferences
    SET
      enabled = ${nextEnabled},
      email_notifications = ${nextEmail},
      in_app_notifications = ${nextInApp},
      active_cv_id = ${nextActiveCvId},
      frequency = ${nextFreq},
      preferred_location = ${nextLoc},
      preferred_role = ${nextRole},
      remote_only = ${nextRemoteOnly},
      updated_at = now()
    WHERE user_id = ${userId}
    RETURNING *;
  `;

  return mapPrefRow(updated[0], userId);
}

export async function syncJobsForUser(
  userId: string,
  options: { sendEmail?: boolean; allowWhenDisabled?: boolean } = {}
): Promise<{
  syncedCount: number;
  newCount: number;
  emailedCount: number;
  profile: ExtractedCvProfile | null;
}> {
  const prefs = await getOrInitPreferences(userId);
  if (!prefs.enabled && !options.allowWhenDisabled) {
    return { syncedCount: 0, newCount: 0, emailedCount: 0, profile: null };
  }

  const cv = await resolveActiveCvForUser(userId, prefs.activeCvId);
  if (!cv) {
    return { syncedCount: 0, newCount: 0, emailedCount: 0, profile: null };
  }

  if (prefs.activeCvId !== cv.id) {
    await sql`
      UPDATE job_alert_preferences SET active_cv_id = ${cv.id}, updated_at = now()
      WHERE user_id = ${userId};
    `;
  }

  const profile = extractCvJobProfile(cv.id, cv.title, cv.data, {
    preferredLocation: prefs.preferredLocation,
    preferredRole: prefs.preferredRole,
    remoteOnly: prefs.remoteOnly,
  });

  const rawJobs = await fetchJobsForProfile(profile);
  const scoredJobs = scoreJobsForProfile(rawJobs, profile, prefs.remoteOnly);

  const newlyInserted: MatchedJobDto[] = [];

  for (const candidate of scoredJobs) {
    const existing = await sql`
      SELECT id, is_deleted FROM matched_jobs
      WHERE user_id = ${userId} AND external_id = ${candidate.externalId}
      LIMIT 1;
    `;

    if (existing.length > 0) {
      if (existing[0].is_deleted) {
        // Never restore jobs explicitly deleted by the user
        continue;
      }
      await sql`
        UPDATE matched_jobs
        SET
          cv_id = ${cv.id},
          match_score = ${candidate.matchScore},
          matched_skills = ${JSON.stringify(candidate.matchedSkills)}::jsonb,
          match_reason = ${candidate.matchReason},
          tags = ${JSON.stringify(candidate.tags)}::jsonb,
          location = ${candidate.location},
          salary = COALESCE(${candidate.salary}, salary)
        WHERE id = ${existing[0].id};
      `;
    } else {
      const inserted = await sql`
        INSERT INTO matched_jobs (
          user_id, cv_id, external_id, source, title, company, location,
          is_remote, job_type, salary, description, apply_url, company_logo,
          tags, matched_skills, match_score, match_reason, posted_at
        )
        VALUES (
          ${userId}, ${cv.id}, ${candidate.externalId}, ${candidate.source},
          ${candidate.title}, ${candidate.company}, ${candidate.location},
          ${candidate.isRemote}, ${candidate.jobType}, ${candidate.salary},
          ${candidate.description}, ${candidate.applyUrl}, ${candidate.companyLogo},
          ${JSON.stringify(candidate.tags)}::jsonb,
          ${JSON.stringify(candidate.matchedSkills)}::jsonb,
          ${candidate.matchScore}, ${candidate.matchReason},
          ${candidate.postedAt.toISOString()}
        )
        RETURNING *;
      `;
      if (inserted[0]) {
        newlyInserted.push(mapJobRow(inserted[0]));
      }
    }
  }

  await sql`
    UPDATE job_alert_preferences
    SET last_fetched_at = now(), updated_at = now()
    WHERE user_id = ${userId};
  `;

  // Create in-app notification if new jobs matched and user wants in-app alerts
  if (newlyInserted.length > 0 && prefs.inAppNotifications) {
    const topMatch = newlyInserted[0];
    const title =
      newlyInserted.length === 1
        ? `New ${topMatch.matchScore}% match: ${topMatch.title}`
        : `${newlyInserted.length} new job matches for ${cv.title}`;
    const message =
      newlyInserted.length === 1
        ? `${topMatch.company} · ${topMatch.location}`
        : `Top match: ${topMatch.title} at ${topMatch.company} (${topMatch.matchScore}%)`;

    await sql`
      INSERT INTO user_notifications (user_id, type, title, message, action_url, job_id)
      VALUES (
        ${userId},
        'job_match',
        ${title},
        ${message},
        ${`/jobs?jobId=${topMatch.id}`},
        ${topMatch.id}
      );
    `;
  }

  // Send email notification when requested & enabled
  let emailedCount = 0;
  if (options.sendEmail && prefs.emailNotifications && newlyInserted.length > 0) {
    const userRows = await sql`
      SELECT email, full_name FROM users WHERE id = ${userId} LIMIT 1;
    `;
    const user = userRows[0];
    if (user?.email) {
      const sent = await sendJobAlertEmail({
        to: String(user.email),
        userName: user.full_name,
        cvTitle: cv.title,
        jobs: newlyInserted.slice(0, 6).map((j) => ({
          id: j.id,
          title: j.title,
          company: j.company,
          location: j.location,
          matchScore: j.matchScore,
          matchedSkills: j.matchedSkills,
          applyUrl: j.applyUrl,
        })),
      });

      if (sent) {
        const emailedIds = newlyInserted.slice(0, 6).map((j) => j.id);
        emailedCount = emailedIds.length;
        for (const jId of emailedIds) {
          await sql`UPDATE matched_jobs SET emailed_at = now() WHERE id = ${jId};`;
        }
        await sql`
          UPDATE job_alert_preferences SET last_emailed_at = now(), updated_at = now()
          WHERE user_id = ${userId};
        `;
      }
    }
  }

  return {
    syncedCount: scoredJobs.length,
    newCount: newlyInserted.length,
    emailedCount,
    profile,
  };
}

export async function getUserJobsDashboard(
  userId: string,
  params: {
    sort?: 'relevant' | 'latest';
    filter?: 'all' | 'unread' | 'saved';
    search?: string;
  } = {}
) {
  const prefs = await getOrInitPreferences(userId);
  const cvs = await sql`
    SELECT id, title, template_key, updated_at
    FROM cvs
    WHERE user_id = ${userId}
    ORDER BY updated_at DESC;
  `;

  const activeCv = await resolveActiveCvForUser(userId, prefs.activeCvId);
  const profileSummary = activeCv
    ? extractCvJobProfile(activeCv.id, activeCv.title, activeCv.data, {
        preferredLocation: prefs.preferredLocation,
        preferredRole: prefs.preferredRole,
        remoteOnly: prefs.remoteOnly,
      })
    : null;

  const jobRows = await sql`
    SELECT *
    FROM matched_jobs
    WHERE user_id = ${userId} AND is_deleted = FALSE
    ORDER BY
      CASE WHEN ${params.sort === 'latest'} THEN posted_at END DESC,
      CASE WHEN ${params.sort !== 'latest'} THEN match_score END DESC,
      posted_at DESC
    LIMIT 100;
  `;

  let jobs = jobRows.map(mapJobRow);

  if (params.filter === 'unread') {
    jobs = jobs.filter((j) => !j.isRead);
  } else if (params.filter === 'saved') {
    jobs = jobs.filter((j) => j.isSaved);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    jobs = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.matchedSkills.some((s) => s.toLowerCase().includes(q))
    );
  }

  const notifCountRows = await sql`
    SELECT COUNT(*)::int AS cnt FROM user_notifications WHERE user_id = ${userId} AND is_read = FALSE;
  `;

  const allActiveRows = await sql`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE is_read = FALSE)::int AS unread,
      COUNT(*) FILTER (WHERE is_saved = TRUE)::int AS saved
    FROM matched_jobs
    WHERE user_id = ${userId} AND is_deleted = FALSE;
  `;

  return {
    preferences: prefs,
    cvs: cvs.map((c: any) => ({
      id: String(c.id),
      title: String(c.title || 'Untitled CV'),
      templateKey: String(c.template_key),
      updatedAt: new Date(c.updated_at).toISOString(),
    })),
    profileSummary,
    jobs,
    counts: {
      total: Number(allActiveRows[0]?.total || 0),
      unread: Number(allActiveRows[0]?.unread || 0),
      saved: Number(allActiveRows[0]?.saved || 0),
      unreadNotifications: Number(notifCountRows[0]?.cnt || 0),
    },
  };
}

export async function getUserNotifications(userId: string) {
  const rows = await sql`
    SELECT *
    FROM user_notifications
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 20;
  `;
  const unreadRows = await sql`
    SELECT COUNT(*)::int AS cnt
    FROM user_notifications
    WHERE user_id = ${userId} AND is_read = FALSE;
  `;
  return {
    notifications: rows.map(mapNotificationRow),
    unreadCount: Number(unreadRows[0]?.cnt || 0),
  };
}

