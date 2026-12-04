import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { sendIssueReportEmail } from '@/lib/email';
import { getClientIp, rateLimit } from '@/lib/rateLimit';
import { handleApiError } from '@/lib/errors';

export const dynamic = 'force-dynamic';

const reportIssueSchema = z.object({
  name: z.string().trim().max(100).optional(),
  email: z
    .string()
    .trim()
    .max(180)
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'Please enter a valid email address',
    })
    .optional(),
  category: z.enum([
    'Bug / Error',
    'Export / Download',
    'Template / Layout',
    'AI Feature',
    'Account / Login',
    'Feedback / Feature',
  ]),
  subject: z.string().trim().min(3, 'Please enter a short subject').max(140),
  description: z.string().trim().min(10, 'Please describe the issue (at least 10 characters)').max(3000),
  pageUrl: z.string().trim().max(300).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const lim = rateLimit(`report-issue:${ip}`, 5, 15 * 60 * 1000);
    if (!lim.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many issue reports sent recently. Please try again in a few minutes.',
          },
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = reportIssueSchema.parse(body);

    let authUser: { userId: string; email: string } | null = null;
    try {
      const user = await requireAuth(req);
      authUser = { userId: user.userId, email: user.email };
    } catch {
      // Optional authentication — public users can also submit issue reports
    }

    const result = await sendIssueReportEmail({
      name: parsed.name,
      email: parsed.email || authUser?.email,
      category: parsed.category,
      subject: parsed.subject,
      description: parsed.description,
      pageUrl: parsed.pageUrl,
      userId: authUser?.userId,
    });

    return NextResponse.json({
      ok: true,
      data: {
        sent: true,
        deliveredTo: result.deliveredTo,
        message: 'Thank you! Your report has been sent to our team.',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

