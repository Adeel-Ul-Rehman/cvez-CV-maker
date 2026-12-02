import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/middleware';
import { handleApiError } from '@/lib/errors';
import { sql } from '@/lib/db';
import { getUserJobsDashboard } from '@/lib/jobs/service';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const { searchParams } = req.nextUrl;

    const sortParam = searchParams.get('sort') === 'latest' ? 'latest' : 'relevant';
    const rawFilter = searchParams.get('filter');
    const filterParam =
      rawFilter === 'unread' || rawFilter === 'saved' ? rawFilter : 'all';
    const search = searchParams.get('search') || '';

    const dashboard = await getUserJobsDashboard(authUser.userId, {
      sort: sortParam,
      filter: filterParam,
      search,
    });

    return NextResponse.json({
      ok: true,
      data: dashboard,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const scope = req.nextUrl.searchParams.get('scope');

    if (scope === 'read') {
      await sql`
        UPDATE matched_jobs
        SET is_deleted = TRUE
        WHERE user_id = ${authUser.userId} AND is_read = TRUE AND is_saved = FALSE;
      `;
    } else {
      await sql`
        UPDATE matched_jobs
        SET is_deleted = TRUE
        WHERE user_id = ${authUser.userId} AND is_saved = FALSE;
      `;
    }

    return NextResponse.json({
      ok: true,
      data: { cleared: true },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

