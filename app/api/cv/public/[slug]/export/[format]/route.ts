import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { generatePdf } from '@/lib/export/pdf';
import { generateDocx } from '@/lib/docx';
import { generatePng, generateJpg } from '@/lib/export/image';
import { badRequest, forbidden, handleApiError, notFound } from '@/lib/errors';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: { slug: string; format: string };
}

const MIME_MAP = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png',
  jpg: 'image/jpeg',
} as const;

type ExportFormat = keyof typeof MIME_MAP;

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const rawFormat = (params.format || '').toLowerCase();
    if (!['pdf', 'docx', 'png', 'jpg'].includes(rawFormat)) {
      throw badRequest('Unsupported export format. Use pdf, docx, png, or jpg.', 'UNSUPPORTED_FORMAT');
    }
    const format = rawFormat as ExportFormat;

    const ip = getClientIp(req);
    const lim = rateLimit(`public-cv-export:${ip}`, 20, 5 * 60 * 1000);
    if (!lim.allowed) {
      return NextResponse.json(
        { ok: false, error: { code: 'RATE_LIMITED', message: 'Too many download requests. Please wait a few minutes.' } },
        { status: 429 }
      );
    }

    const slug = params.slug;
    const rows = await sql`
      SELECT cvs.title, cvs.template_key, cvs.data, cvs.config, templates.definition as template_definition
      FROM cvs
      LEFT JOIN templates ON cvs.template_key = templates.template_key
      WHERE cvs.public_slug = ${slug} AND cvs.is_public = TRUE
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      throw notFound('Public CV not found or link has been disabled.', 'PUBLIC_CV_NOT_FOUND');
    }

    const cv = rows[0];
    // Allow downloads by default unless owner explicitly turned downloads OFF
    if (cv.config?.publicAllowPdf === false) {
      throw forbidden('Downloads are disabled for this shared link.', 'PUBLIC_DOWNLOAD_DISABLED');
    }

    const hideContact = Boolean(cv.config?.publicHideContact);
    const safeData =
      hideContact && cv.data?.basics
        ? {
            ...cv.data,
            basics: {
              ...cv.data.basics,
              email: '',
              phone: '',
            },
          }
        : cv.data;

    const effectiveConfig =
      !cv.config?.layoutHints && cv.template_definition?.layoutHints
        ? { ...(cv.config || {}), layoutHints: cv.template_definition.layoutHints }
        : cv.config;

    let buffer: Buffer;
    if (format === 'pdf') {
      buffer = await generatePdf({ templateKey: cv.template_key, data: safeData, config: effectiveConfig });
    } else if (format === 'docx') {
      buffer = await generateDocx(cv.template_key, { data: safeData, config: effectiveConfig });
    } else if (format === 'png') {
      buffer = await generatePng({ templateKey: cv.template_key, data: safeData, config: effectiveConfig });
    } else {
      buffer = await generateJpg({ templateKey: cv.template_key, data: safeData, config: effectiveConfig });
    }

    const safeTitle = (cv.title || 'resume').replace(/[^a-zA-Z0-9\-_ ]/g, '').trim() || 'resume';

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': MIME_MAP[format],
        'Content-Disposition': `attachment; filename="${safeTitle}.${format}"`,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

