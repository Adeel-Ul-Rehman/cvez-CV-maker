import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/middleware';
import { handleApiError, notFound } from '@/lib/errors';
import { logAdminAction } from '@/lib/admin/audit';
import { enforceAdminRateLimit } from '@/lib/admin/rate-limit';
import {
  captureAndUploadTemplateThumbnail,
  resolveOrSeedAdminTemplateRow,
} from '@/lib/admin/templates';

export async function POST(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin(req);
    enforceAdminRateLimit(admin.userId, true);

    const id = decodeURIComponent(context.params.id);
    const existing = await resolveOrSeedAdminTemplateRow(id);
    if (!existing) {
      throw notFound('Template not found', 'TEMPLATE_NOT_FOUND');
    }

    const def =
      typeof existing.definition === 'string'
        ? JSON.parse(existing.definition)
        : existing.definition || {};

    const captured = await captureAndUploadTemplateThumbnail({
      templateKey: existing.template_key,
      data: def?.sampleData,
      config: {
        ...(def?.defaultConfig || {}),
        ...(def?.layoutHints ? { layoutHints: def.layoutHints } : {}),
      },
    });

    if (captured.captured && captured.url) {
      await sql`
        UPDATE templates
        SET
          thumbnail_url = ${captured.url},
          thumbnail_public_id = ${captured.publicId},
          updated_at = now()
        WHERE id = ${existing.id};
      `;
    }

    logAdminAction(admin.userId, 'capture_template_thumbnail', 'template', existing.id, {
      templateKey: existing.template_key,
      captured: captured.captured,
    });

    return NextResponse.json({
      ok: true,
      captured: captured.captured,
      thumbnailUrl: captured.url || existing.thumbnail_url || null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

