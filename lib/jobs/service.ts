import { sql } from '@/lib/db';
import { extractCvJobProfile, scoreJobsForProfile } from './matcher';
import { fetchJobsForProfile } from './fetcher';
import { sendJobAlertEmail } from '@/lib/email';
import {
  JOB_DAILY_CAP,
  JOB_EXPIRY_DAYS,
  JOB_MAX_INBOX,
  type ExtractedCvProfile,
  type JobAlertFrequency,
  type JobAlertPreferencesDto,
  type JobCvSource,
  type MatchedJobDto,
  type UserNotificationDto,
  type WorkScope,
} from './types';

function clampMinScore(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 60;
  return Math.min(95, Math.max(40, Math.round(n)));
}

function mapPrefRow(row: any, userId: string): JobAlertPreferencesDto {
  if (!row) {
    return {
      userId,
      enabled: false,
      emailNotifications: true,
      inAppNotifications: true,
      activeCvId: null,
      cvSource: 'library',
      uploadedCvName: null,
      hasUploadedCv: false,
      frequency: 'daily',
      workScope: 'national',
      openToRelocate: false,
      openToRemote: true,
      minMatchScore: 60,
      dailyCap: JOB_DAILY_CAP,
      preferredLocation: null,
      preferredRole: null,
      remoteOnly: false,
      lastFetchedAt: null,
      lastEmailedAt: null,
    };
  }
  const workScope: WorkScope =
    row.work_scope === 'local' || row.work_scope === 'international' ? row.work_scope : 'national';
  const cvSource: JobCvSource = row.cv_source === 'uploaded' && row.uploaded_cv_data ? 'uploaded' : 'library';

  return {
    userId: String(row.user_id),
    enabled: Boolean(row.enabled),
    emailNotifications: Boolean(row.email_notifications),
    inAppNotifications: Boolean(row.in_app_notifications),
    activeCvId: row.active_cv_id ? String(row.active_cv_id) : null,
    cvSource,
    uploadedCvName: row.uploaded_cv_name ?? null,
    hasUploadedCv: Boolean(row.uploaded_cv_data),
    frequency: row.frequency === 'instant' ? 'instant' : 'daily',
    workScope,
    openToRelocate: Boolean(row.open_to_relocate),
    openToRemote: row.open_to_remote !== undefined ? Boolean(row.open_to_remote) : true,
    minMatchScore: clampMinScore(row.min_match_score ?? 60),
    dailyCap: Math.max(1, Math.min(20, Number(row.daily_cap ?? JOB_DAILY_CAP))),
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

  const latestCv = await sql`
    SELECT id FROM cvs WHERE user_id = ${userId} ORDER BY updated_at DESC LIMIT 1;
  `;
  const defaultCvId = latestCv[0]?.id || null;

  const inserted = await sql`
    INSERT INTO job_alert_preferences (user_id, active_cv_id, min_match_score, daily_cap)
    VALUES (${userId}, ${defaultCvId}, 60, ${JOB_DAILY_CAP})
    ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
    RETURNING *;
  `;
  return mapPrefRow(inserted[0], userId);
}

export async function resolveActiveCvForUser(
  userId: string,
  requestedCvId?: string | null,
  preferredSource?: JobCvSource
): Promise<{ id: string; title: string; data: Record<string, any>; cvSource: JobCvSource } | null> {
  // Prefer device-uploaded CV when cv_source = 'uploaded'
  if (preferredSource === 'uploaded') {
    const prefRows = await sql`
      SELECT uploaded_cv_name, uploaded_cv_data
      FROM job_alert_preferences
      WHERE user_id = ${userId}
      LIMIT 1;
    `;
    if (prefRows[0]?.uploaded_cv_data) {
      return {
        id: 'uploaded',
        title: String(prefRows[0].uploaded_cv_name || 'Uploaded CV'),
        data: prefRows[0].uploaded_cv_data as Record<string, any>,
        cvSource: 'uploaded',
      };
    }
  }

  if (requestedCvId) {
    const rows = await sql`
      SELECT id, title, data FROM cvs WHERE id = ${requestedCvId} AND user_id = ${userId} LIMIT 1;
    `;
    if (rows[0]) {
      return {
        id: String(rows[0].id),
        title: String(rows[0].title || 'Untitled CV'),
        data: (rows[0].data || {}) as Record<string, any>,
        cvSource: 'library',
      };
    }
  }

  const latest = await sql`
    SELECT id, title, data FROM cvs WHERE user_id = ${userId} ORDER BY updated_at DESC LIMIT 1;
  `;
  if (latest[0]) {
    return {
      id: String(latest[0].id),
      title: String(latest[0].title || 'Untitled CV'),
      data: (latest[0].data || {}) as Record<string, any>,
      cvSource: 'library',
    };
  }

  // Fallback to uploaded CV if user has no CVez library CVs yet
  const fallbackUploaded = await sql`
    SELECT uploaded_cv_name, uploaded_cv_data
    FROM job_alert_preferences
    WHERE user_id = ${userId} AND uploaded_cv_data IS NOT NULL
    LIMIT 1;
  `;
  if (fallbackUploaded[0]?.uploaded_cv_data) {
    return {
      id: 'uploaded',
      title: String(fallbackUploaded[0].uploaded_cv_name || 'Uploaded CV'),
      data: fallbackUploaded[0].uploaded_cv_data as Record<string, any>,
      cvSource: 'uploaded',
    };
  }

  return null;
}

/**
 * Purges jobs older than 7 days and keeps at most JOB_MAX_INBOX (20) non-saved active matches.
 */
export async function purgeExpiredAndEnforceInboxLimit(userId: string): Promise<void> {
  // 1. Delete jobs older than strict 7-day freshness expiry
  await sql`
    DELETE FROM matched_jobs
    WHERE user_id = ${userId}
      AND is_deleted = FALSE
      AND posted_at < NOW() - (${JOB_EXPIRY_DAYS} * INTERVAL '1 day');
  `;

  // 2. Cap active non-saved inbox to top JOB_MAX_INBOX (20) by relevance & recency
  await sql`
    DELETE FROM matched_jobs
    WHERE id IN (
      SELECT id FROM matched_jobs
      WHERE user_id = ${userId}
        AND is_deleted = FALSE
        AND is_saved = FALSE
      ORDER BY match_score DESC, posted_at DESC
      OFFSET ${JOB_MAX_INBOX}
    );
  `;
}

export async function saveUploadedCvForJobs(
  userId: string,
  fileName: string,
  cvData: Record<string, any>
): Promise<JobAlertPreferencesDto> {
  await getOrInitPreferences(userId);
  const updated = await sql`
    UPDATE job_alert_preferences
    SET
      cv_source = 'uploaded',
      uploaded_cv_name = ${fileName.slice(0, 140)},
      uploaded_cv_data = ${JSON.stringify(cvData)}::jsonb,
      updated_at = now()
    WHERE user_id = ${userId}
    RETURNING *;
  `;
  // Clear non-saved inbox from previous CV so re-matching reflects the uploaded CV cleanly
  await sql`
    DELETE FROM matched_jobs
    WHERE user_id = ${userId} AND is_saved = FALSE;
  `;
  return mapPrefRow(updated[0], userId);
}

export interface UpdatePreferencesInput {
  enabled?: boolean;
  emailNotifications?: boolean;
  inAppNotifications?: boolean;
  activeCvId?: string | null;
  cvSource?: JobCvSource;
  frequency?: JobAlertFrequency;
  workScope?: WorkScope;
  openToRelocate?: boolean;
  openToRemote?: boolean;
  minMatchScore?: number;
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

  const nextCvSource: JobCvSource =
    patch.cvSource === 'uploaded' && current.hasUploadedCv
      ? 'uploaded'
      : patch.cvSource === 'library'
        ? 'library'
        : current.cvSource;

  const nextEnabled = patch.enabled !== undefined ? patch.enabled : current.enabled;
  const nextEmail = patch.emailNotifications !== undefined ? patch.emailNotifications : current.emailNotifications;
  const nextInApp = patch.inAppNotifications !== undefined ? patch.inAppNotifications : current.inAppNotifications;
  const nextFreq = patch.frequency !== undefined ? patch.frequency : current.frequency;
  const nextWorkScope: WorkScope =
    patch.workScope === 'local' || patch.workScope === 'national' || patch.workScope === 'international'
      ? patch.workScope
      : current.workScope;
  const nextRelocate = patch.openToRelocate !== undefined ? patch.openToRelocate : current.openToRelocate;
  const nextOpenToRemote = patch.openToRemote !== undefined ? patch.openToRemote : current.openToRemote;
  const nextMinScore =
    patch.minMatchScore !== undefined ? clampMinScore(patch.minMatchScore) : current.minMatchScore;
  const nextLoc =
    patch.preferredLocation !== undefined ? patch.preferredLocation?.trim() || null : current.preferredLocation;
  const nextRole =
    patch.preferredRole !== undefined ? patch.preferredRole?.trim() || null : current.preferredRole;
  const nextRemoteOnly = patch.remoteOnly !== undefined ? patch.remoteOnly : current.remoteOnly;

  const scopeOrCvChanged =
    nextWorkScope !== current.workScope ||
    nextOpenToRemote !== current.openToRemote ||
    nextRelocate !== current.openToRelocate ||
    nextCvSource !== current.cvSource ||
    nextActiveCvId !== current.activeCvId ||
    nextLoc !== current.preferredLocation ||
    nextRole !== current.preferredRole;

  const updated = await sql`
    UPDATE job_alert_preferences
    SET
      enabled = ${nextEnabled},
      email_notifications = ${nextEmail},
      in_app_notifications = ${nextInApp},
      active_cv_id = ${nextActiveCvId},
      cv_source = ${nextCvSource},
      frequency = ${nextFreq},
      work_scope = ${nextWorkScope},
      open_to_relocate = ${nextRelocate},
      open_to_remote = ${nextOpenToRemote},
      min_match_score = ${nextMinScore},
      preferred_location = ${nextLoc},
      preferred_role = ${nextRole},
      remote_only = ${nextRemoteOnly},
      updated_at = now()
    WHERE user_id = ${userId}
    RETURNING *;
  `;

  // If targeting criteria changed, drop un-saved stale matches so fresh scan uses new settings cleanly
  if (scopeOrCvChanged) {
    await sql`
      DELETE FROM matched_jobs WHERE user_id = ${userId} AND is_saved = FALSE;
    `;
  }

  return mapPrefRow(updated[0], userId);
}

export async function syncJobsForUser(
  userId: string,
  options: { sendEmail?: boolean; allowWhenDisabled?: boolean } = {}
): Promise<{
  syncedCount: number;
  newCount: number;
  emailedCount: number;
  dailyCapReached: boolean;
  profile: ExtractedCvProfile | null;
}> {
  const prefs = await getOrInitPreferences(userId);
  if (!prefs.enabled && !options.allowWhenDisabled) {
    return { syncedCount: 0, newCount: 0, emailedCount: 0, dailyCapReached: false, profile: null };
  }

  await purgeExpiredAndEnforceInboxLimit(userId);

  const cv = await resolveActiveCvForUser(userId, prefs.activeCvId, prefs.cvSource);
  if (!cv) {
    return { syncedCount: 0, newCount: 0, emailedCount: 0, dailyCapReached: false, profile: null };
  }

  if (cv.cvSource === 'library' && prefs.activeCvId !== cv.id) {
    await sql`
      UPDATE job_alert_preferences SET active_cv_id = ${cv.id}, updated_at = now()
      WHERE user_id = ${userId};
    `;
  }

  // Enforce strict daily new-match cap (default Top 5 / 24h)
  const dailyRows = await sql`
    SELECT COUNT(*)::int AS cnt
    FROM matched_jobs
    WHERE user_id = ${userId}
      AND is_deleted = FALSE
      AND created_at >= NOW() - INTERVAL '24 hours';
  `;
  const alreadyAddedToday = Number(dailyRows[0]?.cnt || 0);
  const remainingDailySlots = Math.max(0, prefs.dailyCap - alreadyAddedToday);

  const profile = extractCvJobProfile(cv.id, cv.title, cv.data, {
    cvSource: cv.cvSource,
    preferredLocation: prefs.preferredLocation,
    preferredRole: prefs.preferredRole,
    remoteOnly: prefs.remoteOnly,
    workScope: prefs.workScope,
    openToRelocate: prefs.openToRelocate,
    openToRemote: prefs.openToRemote,
    minMatchScore: prefs.minMatchScore,
  });

  const rawJobs = await fetchJobsForProfile(profile);
  const scoredJobs = scoreJobsForProfile(rawJobs, profile, prefs.remoteOnly);

  const newlyInserted: MatchedJobDto[] = [];
  const dbCvId = cv.cvSource === 'library' ? cv.id : null;

  for (const candidate of scoredJobs) {
    const existing = await sql`
      SELECT id, is_deleted FROM matched_jobs
      WHERE user_id = ${userId} AND external_id = ${candidate.externalId}
      LIMIT 1;
    `;

    if (existing.length > 0) {
      if (existing[0].is_deleted) continue;
      await sql`
        UPDATE matched_jobs
        SET
          cv_id = ${dbCvId},
          match_score = ${candidate.matchScore},
          matched_skills = ${JSON.stringify(candidate.matchedSkills)}::jsonb,
          match_reason = ${candidate.matchReason},
          tags = ${JSON.stringify(candidate.tags)}::jsonb,
          location = ${candidate.location},
          salary = COALESCE(${candidate.salary}, salary)
        WHERE id = ${existing[0].id};
      `;
    } else {
      // Stop inserting once daily quota (e.g. 5 highest-scoring matches/day) is full
      if (newlyInserted.length >= remainingDailySlots) {
        continue;
      }

      const inserted = await sql`
        INSERT INTO matched_jobs (
          user_id, cv_id, external_id, source, title, company, location,
          is_remote, job_type, salary, description, apply_url, company_logo,
          tags, matched_skills, match_score, match_reason, posted_at
        )
        VALUES (
          ${userId}, ${dbCvId}, ${candidate.externalId}, ${candidate.source},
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

  await purgeExpiredAndEnforceInboxLimit(userId);

  await sql`
    UPDATE job_alert_preferences
    SET last_fetched_at = now(), updated_at = now()
    WHERE user_id = ${userId};
  `;

  if (newlyInserted.length > 0 && prefs.inAppNotifications) {
    const topMatch = newlyInserted[0];
    const title =
      newlyInserted.length === 1
        ? `New ${topMatch.matchScore}% match: ${topMatch.title}`
        : `${newlyInserted.length} top job matches for ${cv.title}`;
    const message =
      newlyInserted.length === 1
        ? `${topMatch.company} · ${topMatch.location}`
        : `Best match: ${topMatch.title} at ${topMatch.company} (${topMatch.matchScore}%)`;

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
        jobs: newlyInserted.slice(0, JOB_DAILY_CAP).map((j) => ({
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
        const emailedIds = newlyInserted.slice(0, JOB_DAILY_CAP).map((j) => j.id);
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
    dailyCapReached: remainingDailySlots === 0 && scoredJobs.length > 0,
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
  await purgeExpiredAndEnforceInboxLimit(userId);
  const prefs = await getOrInitPreferences(userId);

  const cvs = await sql`
    SELECT id, title, template_key, updated_at
    FROM cvs
    WHERE user_id = ${userId}
    ORDER BY updated_at DESC;
  `;

  const activeCv = await resolveActiveCvForUser(userId, prefs.activeCvId, prefs.cvSource);
  const profileSummary = activeCv
    ? extractCvJobProfile(activeCv.id, activeCv.title, activeCv.data, {
        cvSource: activeCv.cvSource,
        preferredLocation: prefs.preferredLocation,
        preferredRole: prefs.preferredRole,
        remoteOnly: prefs.remoteOnly,
        workScope: prefs.workScope,
        openToRelocate: prefs.openToRelocate,
        openToRemote: prefs.openToRemote,
        minMatchScore: prefs.minMatchScore,
      })
    : null;

  // Strictly enforce both 7-day freshness AND minimum relevance score on display
  const jobRows = await sql`
    SELECT *
    FROM matched_jobs
    WHERE user_id = ${userId}
      AND is_deleted = FALSE
      AND match_score >= ${prefs.minMatchScore}
      AND posted_at >= NOW() - (${JOB_EXPIRY_DAYS} * INTERVAL '1 day')
    ORDER BY
      CASE WHEN ${params.sort === 'latest'} THEN posted_at END DESC,
      CASE WHEN ${params.sort !== 'latest'} THEN match_score END DESC,
      posted_at DESC
    LIMIT 60;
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
    WHERE user_id = ${userId}
      AND is_deleted = FALSE
      AND match_score >= ${prefs.minMatchScore}
      AND posted_at >= NOW() - (${JOB_EXPIRY_DAYS} * INTERVAL '1 day');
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
