import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { handleApiError, notFound } from '@/lib/errors';
import { getTemplate } from '@/templates/registry';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

interface RouteParams {
  params: { slug: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const ip = getClientIp(req);
    const lim = rateLimit(`public-cv:${ip}`, 60, 60 * 1000);
    if (!lim.allowed) {
      return NextResponse.json(
        { ok: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
        { status: 429 }
      );
    }

    const slug = params.slug;

    const rows = await sql`
      SELECT
        cvs.title,
        cvs.template_key,
        cvs.data,
        cvs.config,
        cvs.updated_at,
        templates.name as template_name,
        templates.definition as template_definition,
        users.full_name,
        users.avatar_url
      FROM cvs
      LEFT JOIN templates ON cvs.template_key = templates.template_key
      JOIN users ON cvs.user_id = users.id
      WHERE cvs.public_slug = ${slug} AND cvs.is_public = TRUE
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      throw notFound('Public CV not found', 'PUBLIC_CV_NOT_FOUND');
    }

    const row = rows[0];
    const resolvedTemplateName =
      row.template_name || getTemplate(row.template_key)?.name || row.template_key;

    const hideContact = Boolean(row.config?.publicHideContact);
    // Default public downloads ON unless explicitly set to false by owner
    const allowPdf = row.config?.publicAllowPdf !== false;
    const effectiveConfig =
      !row.config?.layoutHints && row.template_definition?.layoutHints
        ? { ...(row.config || {}), layoutHints: row.template_definition.layoutHints }
        : row.config;

    const safeData =
      hideContact && row.data?.basics
        ? {
            ...row.data,
            basics: {
              ...row.data.basics,
              email: '',
              phone: '',
            },
          }
        : row.data;

    return NextResponse.json(
      {
        ok: true,
        data: {
          cv: {
            title: row.title,
            template_key: row.template_key,
            data: safeData,
            config: effectiveConfig,
            updated_at: row.updated_at,
            template_name: resolvedTemplateName,
            allowPdf,
            hideContact,
          },
          user: {
            fullName: row.full_name,
            avatarUrl: row.avatar_url,
          },
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
