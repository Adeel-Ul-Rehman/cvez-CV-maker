import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { generatePdf } from '@/lib/export/pdf';
import { forbidden, handleApiError, notFound } from '@/lib/errors';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: { slug: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const ip = getClientIp(req);
    const lim = rateLimit(`public-cv-pdf:${ip}`, 10, 5 * 60 * 1000);
    if (!lim.allowed) {
      return NextResponse.json(
        { ok: false, error: { code: 'RATE_LIMITED', message: 'Too many PDF download requests' } },
        { status: 429 }
      );
    }

    const slug = params.slug;
    const rows = await sql`
      SELECT title, template_key, data, config
      FROM cvs
      WHERE public_slug = ${slug} AND is_public = TRUE
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      throw notFound('Public CV not found', 'PUBLIC_CV_NOT_FOUND');
    }

    const cv = rows[0];
    // Allow downloads by default unless owner explicitly disabled them
    if (cv.config?.publicAllowPdf === false) {
      throw forbidden('PDF download is disabled for this shared link', 'PUBLIC_PDF_DISABLED');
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

    const pdfBuffer = await generatePdf({
      templateKey: cv.template_key,
      data: safeData,
      config: cv.config,
    });

    const safeTitle = (cv.title || 'resume').replace(/[^a-zA-Z0-9\-_ ]/g, '').trim() || 'resume';

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeTitle}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

