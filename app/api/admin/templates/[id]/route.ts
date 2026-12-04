import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/middleware';
import { badRequest, conflict, handleApiError, notFound } from '@/lib/errors';
import { adminUpdateTemplateSchema } from '@/lib/schemas/admin';
import { logAdminAction } from '@/lib/admin/audit';
import { enforceAdminRateLimit } from '@/lib/admin/rate-limit';
import { deleteAsset } from '@/lib/cloudinary';
import { resolveOrSeedAdminTemplateRow } from '@/lib/admin/templates';
import { getTemplate } from '@/templates/registry';

export async function GET(
  req: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin(req);
    enforceAdminRateLimit(admin.userId, false);

    const id = decodeURIComponent(context.params.id);
    const row = await resolveOrSeedAdminTemplateRow(id);
    if (!row) {
      throw notFound('Template not found', 'TEMPLATE_NOT_FOUND');
    }

    const cvRows = await sql`
      SELECT COUNT(*)::int AS count
      FROM cvs
      WHERE template_key = ${row.template_key};
    `;
    const cvCount = Number(cvRows?.[0]?.count || 0);
    const isImported = !getTemplate(row.template_key);

    return NextResponse.json({
      ok: true,
      template: {
        id: row.id,
        templateKey: row.template_key,
        name: row.name,
        description: row.description || '',
        category: row.category,
        thumbnailUrl: row.thumbnail_url,
        isActive: row.is_active !== false,
        displayOrder: Number(row.display_order || 0),
        isImported,
      },
      cvCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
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

    const body = await req.json();
    const parsed = adminUpdateTemplateSchema.safeParse(body);
    if (!parsed.success) {
      throw badRequest(
        parsed.error.issues[0]?.message || 'Invalid update payload',
        'VALIDATION_ERROR'
      );
    }

    const updates = parsed.data;
    const nextName = updates.name ?? existing.name;
    const nextDesc =
      updates.description !== undefined ? updates.description : existing.description;
    const nextCat = updates.category ?? existing.category;
    const nextActive =
      updates.isActive !== undefined ? updates.isActive : existing.is_active;
    const nextOrder =
      updates.displayOrder !== undefined
        ? updates.displayOrder
        : existing.display_order;
    const nextThumb =
      updates.thumbnailUrl !== undefined
        ? updates.thumbnailUrl.trim() || null
        : existing.thumbnail_url;

    const updatedRows = await sql`
      UPDATE templates
      SET
        name = ${nextName},
        description = ${nextDesc},
        category = ${nextCat},
        is_active = ${nextActive},
        display_order = ${nextOrder},
        thumbnail_url = ${nextThumb},
        updated_at = now()
      WHERE id = ${existing.id}
      RETURNING id, template_key, name, description, category, thumbnail_url, is_active, display_order, updated_at;
    `;

    const updated = updatedRows[0];
    logAdminAction(admin.userId, 'update_template', 'template', updated.id, {
      templateKey: updated.template_key,
      isActive: updated.is_active,
    });

    return NextResponse.json({
      ok: true,
      template: {
        id: updated.id,
        templateKey: updated.template_key,
        name: updated.name,
        description: updated.description || '',
        category: updated.category,
        thumbnailUrl: updated.thumbnail_url,
        isActive: updated.is_active,
        displayOrder: updated.display_order,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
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

    if (getTemplate(existing.template_key)) {
      throw conflict(
        'Built-in registry templates cannot be deleted permanently. Turn them OFF instead to hide them from users.',
        'BUILTIN_TEMPLATE_PROTECTED'
      );
    }

    const cvRows = await sql`
      SELECT COUNT(*)::int AS count
      FROM cvs
      WHERE template_key = ${existing.template_key};
    `;
    const cvCount = Number(cvRows?.[0]?.count || 0);
    if (cvCount > 0) {
      throw conflict(
        `Cannot delete "${existing.name}" because ${cvCount} user CV(s) currently use it. Toggle it OFF instead.`,
        'TEMPLATE_IN_USE'
      );
    }

    if (existing.thumbnail_public_id) {
      try {
        await deleteAsset(existing.thumbnail_public_id);
      } catch {
        // Non-blocking asset cleanup
      }
    }

    await sql`DELETE FROM templates WHERE id = ${existing.id};`;

    logAdminAction(admin.userId, 'delete_template', 'template', existing.id, {
      templateKey: existing.template_key,
    });

    return NextResponse.json({
      ok: true,
      message: 'Imported template deleted successfully',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
