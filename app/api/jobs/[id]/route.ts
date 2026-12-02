import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { badRequest, handleApiError, notFound } from '@/lib/errors';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid('Invalid job ID');

const patchJobSchema = z.object({
  isRead: z.boolean().optional(),
  isSaved: z.boolean().optional(),
});

function formatJob(row: any) {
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

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await requireAuth(req);
    const idCheck = uuidSchema.safeParse(params.id);
    if (!idCheck.success) {
      throw badRequest('Invalid job ID', 'INVALID_JOB_ID');
    }

    const rows = await sql`
      UPDATE matched_jobs
      SET is_read = TRUE
      WHERE id = ${idCheck.data} AND user_id = ${authUser.userId} AND is_deleted = FALSE
      RETURNING *;
    `;

    if (rows.length === 0) {
      throw notFound('Job opportunity not found or was deleted.', 'JOB_NOT_FOUND');
    }

    // Also mark corresponding notification as read if any
    await sql`
      UPDATE user_notifications
      SET is_read = TRUE
      WHERE user_id = ${authUser.userId} AND job_id = ${idCheck.data} AND is_read = FALSE;
    `;

    return NextResponse.json({
      ok: true,
      data: { job: formatJob(rows[0]) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await requireAuth(req);
    const idCheck = uuidSchema.safeParse(params.id);
    if (!idCheck.success) {
      throw badRequest('Invalid job ID', 'INVALID_JOB_ID');
    }

    const body = await req.json();
    const parsed = patchJobSchema.parse(body);

    const existing = await sql`
      SELECT id, is_read, is_saved FROM matched_jobs
      WHERE id = ${idCheck.data} AND user_id = ${authUser.userId} AND is_deleted = FALSE
      LIMIT 1;
    `;

    if (existing.length === 0) {
      throw notFound('Job opportunity not found.', 'JOB_NOT_FOUND');
    }

    const nextRead = parsed.isRead !== undefined ? parsed.isRead : Boolean(existing[0].is_read);
    const nextSaved = parsed.isSaved !== undefined ? parsed.isSaved : Boolean(existing[0].is_saved);

    const updated = await sql`
      UPDATE matched_jobs
      SET is_read = ${nextRead}, is_saved = ${nextSaved}
      WHERE id = ${idCheck.data} AND user_id = ${authUser.userId}
      RETURNING *;
    `;

    if (nextRead) {
      await sql`
        UPDATE user_notifications
        SET is_read = TRUE
        WHERE user_id = ${authUser.userId} AND job_id = ${idCheck.data} AND is_read = FALSE;
      `;
    }

    return NextResponse.json({
      ok: true,
      data: { job: formatJob(updated[0]) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await requireAuth(req);
    const idCheck = uuidSchema.safeParse(params.id);
    if (!idCheck.success) {
      throw badRequest('Invalid job ID', 'INVALID_JOB_ID');
    }

    const rows = await sql`
      UPDATE matched_jobs
      SET is_deleted = TRUE, is_saved = FALSE
      WHERE id = ${idCheck.data} AND user_id = ${authUser.userId}
      RETURNING id;
    `;

    if (rows.length === 0) {
      throw notFound('Job opportunity not found.', 'JOB_NOT_FOUND');
    }

    await sql`
      DELETE FROM user_notifications
      WHERE user_id = ${authUser.userId} AND job_id = ${idCheck.data};
    `;

    return NextResponse.json({
      ok: true,
      data: { deletedId: String(rows[0].id) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

