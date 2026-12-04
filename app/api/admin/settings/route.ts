import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/middleware';
import { badRequest, handleApiError } from '@/lib/errors';
import { logAdminAction } from '@/lib/admin/audit';
import { enforceAdminRateLimit } from '@/lib/admin/rate-limit';
import { TEMPLATES } from '@/templates/registry';
import { env } from '@/lib/env';

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin(req);
    enforceAdminRateLimit(admin.userId, false);

    const [tplRows, userStatsRows, cvStatsRows] = await Promise.all([
      sql`SELECT template_key, is_active FROM templates;`,
      sql`
        SELECT
          COUNT(*)::int AS total_users,
          COUNT(*) FILTER (WHERE email_verified = TRUE)::int AS verified_users
        FROM users;
      `,
      sql`
        SELECT
          COUNT(*)::int AS total_cvs,
          COUNT(*) FILTER (WHERE is_public = TRUE)::int AS public_cvs
        FROM cvs;
      `,
    ]);

    const dbByKey = new Map<string, boolean>();
    for (const r of tplRows || []) {
      dbByKey.set(r.template_key, r.is_active !== false);
    }

    const staticKeys = new Set(TEMPLATES.map((t) => t.key));
    let activeCount = 0;
    let inactiveCount = 0;
    let importedCount = 0;

    for (const t of TEMPLATES) {
      const active = dbByKey.has(t.key) ? dbByKey.get(t.key)! : true;
      if (active) activeCount++;
      else inactiveCount++;
    }
    for (const r of tplRows || []) {
      if (!staticKeys.has(r.template_key)) {
        importedCount++;
        if (r.is_active !== false) activeCount++;
        else inactiveCount++;
      }
    }

    return NextResponse.json({
      ok: true,
      diagnostics: {
        adminEmail: env.ADMIN_EMAIL || admin.email,
        databaseConnected: true,
        cloudinaryConfigured: Boolean(
          env.CLOUDINARY_CLOUD_NAME &&
            env.CLOUDINARY_API_KEY &&
            env.CLOUDINARY_API_SECRET
        ),
        aiConfigured: Boolean(env.GEMINI_API_KEY || env.GROQ_API_KEY),
        smtpConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER),
      },
      summary: {
        registryCount: TEMPLATES.length,
        seededCount: tplRows?.length || 0,
        importedCount,
        activeTemplates: activeCount,
        inactiveTemplates: inactiveCount,
        totalUsers: Number(userStatsRows?.[0]?.total_users || 0),
        verifiedUsers: Number(userStatsRows?.[0]?.verified_users || 0),
        totalCvs: Number(cvStatsRows?.[0]?.total_cvs || 0),
        publicCvs: Number(cvStatsRows?.[0]?.public_cvs || 0),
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
    const action = body?.action;

    if (
      action !== 'sync_registry' &&
      action !== 'enable_all_templates' &&
      action !== 'enable_imported_templates' &&
      action !== 'disable_imported_templates'
    ) {
      throw badRequest('Invalid settings action', 'INVALID_ACTION');
    }

    if (action === 'sync_registry' || action === 'enable_all_templates') {
      let synced = 0;
      for (let i = 0; i < TEMPLATES.length; i++) {
        const t = TEMPLATES[i];
        await sql`
          INSERT INTO templates (
            template_key,
            name,
            description,
            category,
            definition,
            is_active,
            display_order
          ) VALUES (
            ${t.key},
            ${t.name},
            ${t.description},
            ${t.category},
            ${JSON.stringify({
              sourceFile: t.sourceFile,
              supportedSections: t.supportedSections,
              defaultConfig: t.defaultConfig,
              layoutHints: t.layoutHints || {
                columns: 1,
                hasSidebar: false,
                headerStyle: 'left',
              },
            })}::jsonb,
            TRUE,
            ${i + 1}
          )
          ON CONFLICT (template_key) DO NOTHING;
        `;
        synced++;
      }

      if (action === 'enable_all_templates') {
        await sql`UPDATE templates SET is_active = TRUE, updated_at = now();`;
      }

      logAdminAction(admin.userId, action, 'template', null, { synced });
      return NextResponse.json({
        ok: true,
        message:
          action === 'enable_all_templates'
            ? `Synced ${synced} built-in templates and activated all templates site-wide.`
            : `Synced ${synced} built-in templates into PostgreSQL.`,
      });
    }

    const staticKeys = TEMPLATES.map((t) => t.key);
    const targetActive = action === 'enable_imported_templates';
    await sql`
      UPDATE templates
      SET is_active = ${targetActive}, updated_at = now()
      WHERE NOT (template_key = ANY(${staticKeys}));
    `;

    logAdminAction(admin.userId, action, 'template', null, { targetActive });
    return NextResponse.json({
      ok: true,
      message: targetActive
        ? 'All imported Word templates are now ON.'
        : 'All imported Word templates have been turned OFF.',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
