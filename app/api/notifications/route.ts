import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { handleApiError } from '@/lib/errors';
import { sql } from '@/lib/db';
import { getUserNotifications } from '@/lib/jobs/service';

export const dynamic = 'force-dynamic';

const markReadSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const data = await getUserNotifications(authUser.userId);
    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authUser = await requireAuth(req);
    const body = await req.json();
    const parsed = markReadSchema.parse(body);

    if (parsed.markAll) {
      await sql`
        UPDATE user_notifications
        SET is_read = TRUE
        WHERE user_id = ${authUser.userId} AND is_read = FALSE;
      `;
    } else if (parsed.id) {
      await sql`
        UPDATE user_notifications
        SET is_read = TRUE
        WHERE id = ${parsed.id} AND user_id = ${authUser.userId};
      `;
    }

    const updated = await getUserNotifications(authUser.userId);
    return NextResponse.json({
      ok: true,
      data: updated,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

