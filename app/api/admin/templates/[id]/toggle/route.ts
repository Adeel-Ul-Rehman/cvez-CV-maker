import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/middleware';
import { handleApiError, notFound } from '@/lib/errors';
import { logAdminAction } from '@/lib/admin/audit';
import { enforceAdminRateLimit } from '@/lib/admin/rate-limit';
import { resolveOrSeedAdminTemplateRow } from '@/lib/admin/templates';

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

    let nextActive = !(existing.is_active !== false);
    try {
      const body = await req.json().catch(() => null);
      if (body && typeof body.isActive === 'boolean') {
        nextActive = body.isActive;
      }
    } catch {
      // Ignore empty body
    }

    const updatedRows = await sql`
      UPDATE templates
      SET is_active = ${nextActive}, updated_at = now()
      WHERE id = ${existing.id}
      RETURNING id, template_key, name, is_active, updated_at;
    `;

    const updated = updatedRows[0];
    logAdminAction(admin.userId, 'toggle_template', 'template', updated.id, {
      templateKey: updated.template_key,
      isActive: updated.is_active,
    });

    return NextResponse.json({
      ok: true,
      template: {
        id: updated.id,
        templateKey: updated.template_key,
        name: updated.name,
        isActive: updated.is_active,
      },
      isActive: updated.is_active,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
