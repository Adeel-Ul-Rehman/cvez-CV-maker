import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/middleware';
import { badRequest, conflict, handleApiError } from '@/lib/errors';
import { adminCreateTemplateSchema } from '@/lib/schemas/admin';
import { logAdminAction } from '@/lib/admin/audit';
import { enforceAdminRateLimit } from '@/lib/admin/rate-limit';
import { getTemplate, TEMPLATES } from '@/templates/registry';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin(req);
    enforceAdminRateLimit(admin.userId, false);

    const [dbRows, cvCountRows] = await Promise.all([
      sql`
        SELECT
          id,
          template_key,
          name,
          description,
          category,
          thumbnail_url,
          definition,
          is_active,
          display_order,
          created_at,
          updated_at
        FROM templates
        ORDER BY display_order ASC, created_at DESC;
      `,
      sql`
        SELECT template_key, COUNT(*)::int AS cv_count
        FROM cvs
        GROUP BY template_key;
      `,
    ]);

    const cvCounts = new Map<string, number>();
    for (const r of cvCountRows || []) {
      cvCounts.set(r.template_key, Number(r.cv_count || 0));
    }

    const staticKeys = new Set(TEMPLATES.map((t) => t.key));
    const dbByKey = new Map<string, any>();
    for (const row of dbRows || []) {
      dbByKey.set(row.template_key, row);
    }

    const items: any[] = [];

    // 1. Custom imported / DB-only templates first so newly imported templates are front and center
    for (const row of dbRows || []) {
      if (staticKeys.has(row.template_key)) continue;
      const def =
        typeof row.definition === 'string'
          ? JSON.parse(row.definition)
          : row.definition || {};
      items.push({
        id: row.id,
        templateKey: row.template_key,
        name: row.name,
        description: row.description || '',
        category: row.category || 'Modern',
        thumbnailUrl: row.thumbnail_url || null,
        isActive: row.is_active !== false,
        displayOrder: Number(row.display_order || 0),
        cvCount: cvCounts.get(row.template_key) || 0,
        isImported: true,
        supportsPhoto: Boolean(def?.defaultConfig?.showPhoto),
        columns: Number(def?.layoutHints?.columns || 1),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });
    }

    // 2. All built-in registry templates merged with DB active status / metadata
    TEMPLATES.forEach((tpl, idx) => {
      const dbRow = dbByKey.get(tpl.key);
      const dbDef = dbRow
        ? typeof dbRow.definition === 'string'
          ? JSON.parse(dbRow.definition)
          : dbRow.definition || {}
        : {};
      items.push({
        id: dbRow?.id || `builtin:${tpl.key}`,
        templateKey: tpl.key,
        name: dbRow?.name || tpl.name,
        description: dbRow?.description ?? tpl.description,
        category: dbRow?.category || tpl.category,
        thumbnailUrl: dbRow?.thumbnail_url || null,
        isActive: dbRow ? dbRow.is_active !== false : true,
        displayOrder: dbRow?.display_order ?? idx + 1,
        cvCount: cvCounts.get(tpl.key) || 0,
        isImported: false,
        supportsPhoto: Boolean(
          dbDef?.defaultConfig?.showPhoto ?? tpl.defaultConfig?.showPhoto
        ),
        columns: Number(
          dbDef?.layoutHints?.columns ?? tpl.layoutHints?.columns ?? 1
        ),
        createdAt: dbRow?.created_at || null,
        updatedAt: dbRow?.updated_at || null,
      });
    });

    items.sort((a, b) => {
      if (a.isImported !== b.isImported) return a.isImported ? -1 : 1;
      return (a.displayOrder || 9999) - (b.displayOrder || 9999);
    });

    return NextResponse.json({
      ok: true,
      templates: items,
      counts: {
        total: items.length,
        active: items.filter((t) => t.isActive).length,
        inactive: items.filter((t) => !t.isActive).length,
        imported: items.filter((t) => t.isImported).length,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin(req);
    enforceAdminRateLimit(admin.userId, true);

    const body = await req.json();
    const parsed = adminCreateTemplateSchema.safeParse(body);
    if (!parsed.success) {
      throw badRequest(
        parsed.error.issues[0]?.message || 'Invalid template data',
        'VALIDATION_ERROR'
      );
    }

    const { templateKey, name, description, category, isActive, displayOrder } =
      parsed.data;

    const existing = await sql`
      SELECT id FROM templates WHERE template_key = ${templateKey} LIMIT 1;
    `;
    if (existing && existing.length > 0) {
      throw conflict(
        `Template with key "${templateKey}" already exists`,
        'TEMPLATE_EXISTS'
      );
    }

    const staticDef = getTemplate(templateKey);
    const definition = staticDef
      ? {
          sourceFile: staticDef.sourceFile,
          supportedSections: staticDef.supportedSections,
          defaultConfig: staticDef.defaultConfig,
          layoutHints: staticDef.layoutHints,
        }
      : {
          sourceFile: 'admin-created',
          supportedSections: [
            'experience',
            'education',
            'skills',
            'projects',
            'certifications',
            'languages',
          ],
          defaultConfig: {
            fontFamily: 'Inter',
            fontSizePt: 10.5,
            primaryColor: '#1e3a8a',
            spacingScale: 1,
            showPhoto: false,
            pageSize: 'A4',
          },
          layoutHints: { columns: 1, hasSidebar: false, headerStyle: 'left' },
        };

    const rows = await sql`
      INSERT INTO templates (
        template_key,
        name,
        description,
        category,
        definition,
        is_active,
        display_order
      ) VALUES (
        ${templateKey},
        ${name},
        ${description},
        ${category},
        ${JSON.stringify(definition)}::jsonb,
        ${isActive},
        ${displayOrder}
      )
      RETURNING id, template_key, name, description, category, thumbnail_url, is_active, display_order, created_at;
    `;

    const created = rows[0];
    logAdminAction(admin.userId, 'create_template', 'template', created.id, {
      templateKey,
      category,
    });

    return NextResponse.json(
      {
        ok: true,
        template: {
          id: created.id,
          templateKey: created.template_key,
          name: created.name,
          description: created.description,
          category: created.category,
          thumbnailUrl: created.thumbnail_url,
          isActive: created.is_active,
          displayOrder: created.display_order,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
