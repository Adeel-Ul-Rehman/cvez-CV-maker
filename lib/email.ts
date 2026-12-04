import nodemailer from 'nodemailer';
import { env } from './env';
import { internalError } from './errors';
import { escapeHtml, isSafeExternalUrl } from './security';

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST || 'smtp.gmail.com',
  port: env.SMTP_PORT || 587,
  secure: env.SMTP_PORT === 465,
  auth:
    env.SMTP_USER && env.SMTP_PASS
      ? {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        }
      : undefined,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000,
});

/**
 * Sends a 6-digit OTP email with plain visible text code.
 * Fails fast if SMTP connection times out.
 */
export async function sendOtpEmail(
  to: string,
  code: string,
  purpose: 'email_verify' | 'password_reset'
): Promise<void> {
  const isVerify = purpose === 'email_verify';
  const subject = isVerify
    ? 'Verify your CV Maker account'
    : 'Reset your CV Maker password';
  const actionText = isVerify
    ? 'verify your email address and activate your account'
    : 'reset your account password';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a; margin-top: 0;">${subject}</h2>
      <p style="color: #334155; font-size: 16px; line-height: 1.5;">Use the verification code below to ${actionText}:</p>
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 18px; text-align: center; border-radius: 8px; margin: 24px 0;">
        <span style="font-family: monospace, Courier; font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #0284c7;">${code}</span>
      </div>
      <p style="color: #64748b; font-size: 14px; line-height: 1.5;">This code will expire in ${env.OTP_EXPIRY_MINUTES} minutes. If you did not request this, please disregard this email.</p>
    </div>
  `;

  const text = `${subject}\n\nYour 6-digit verification code is: ${code}\n\nThis code will expire in ${env.OTP_EXPIRY_MINUTES} minutes. If you did not request this, please ignore this email.`;

  try {
    const fromAddress =
      env.SMTP_FROM && !env.SMTP_FROM.includes('.local')
        ? env.SMTP_FROM
        : env.SMTP_USER
          ? `"CV Maker" <${env.SMTP_USER}>`
          : 'noreply@cvmaker.local';

    await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      text,
      html,
    });
    console.log(`[EMAIL SENT] Verification code successfully sent to ${to}`);
  } catch (error: any) {
    console.error('SMTP Send Error:', error.message || error);
    console.log(`[FALLBACK OTP CODE] For ${to}: ${code}`);
    // If SMTP is unconfigured or in development, allow proceeding so users are never permanently blocked
    if (!env.SMTP_USER || !env.SMTP_PASS || process.env.NODE_ENV !== 'production') {
      return;
    }
    throw internalError('Failed to send email. Please check your SMTP settings.', 'EMAIL_SEND_FAILED');
  }
}

export interface JobAlertEmailItem {
  id: string;
  title: string;
  company: string;
  location: string;
  matchScore: number;
  matchedSkills: string[];
  applyUrl: string;
}

/**
 * Sends a job opportunities digest email with links that open the job description inside CVez.
 */
export async function sendJobAlertEmail(params: {
  to: string;
  userName?: string | null;
  cvTitle: string;
  jobs: JobAlertEmailItem[];
}): Promise<boolean> {
  const { to, userName, cvTitle, jobs } = params;
  if (!jobs || jobs.length === 0) return false;

  const baseUrl = (env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const greetingName = escapeHtml(userName?.trim() || 'there');
  const safeCvTitle = escapeHtml(cvTitle || 'Your CV');
  const topJobs = jobs.slice(0, 6);
  const subject = `${topJobs.length} new job match${topJobs.length > 1 ? 'es' : ''} for "${cvTitle || 'your CV'}"`;

  const jobCardsHtml = topJobs
    .map((job) => {
      const inAppUrl = `${baseUrl}/jobs?jobId=${encodeURIComponent(job.id)}`;
      const safeDirectApply = isSafeExternalUrl(job.applyUrl);
      const skillsText =
        job.matchedSkills.length > 0
          ? `<div style="margin-top:8px;font-size:12px;color:#0369a1;">Matches: ${escapeHtml(
              job.matchedSkills.slice(0, 4).join(', ')
            )}</div>`
          : '';

      return `
        <div style="border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:12px;background:#ffffff;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div>
              <h3 style="margin:0 0 4px 0;font-size:16px;color:#0f172a;">${escapeHtml(job.title)}</h3>
              <p style="margin:0;font-size:13px;color:#475569;">${escapeHtml(job.company)} · ${escapeHtml(job.location)}</p>
            </div>
            <span style="display:inline-block;padding:3px 9px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:12px;font-weight:bold;white-space:nowrap;">${job.matchScore}% Match</span>
          </div>
          ${skillsText}
          <div style="margin-top:12px;">
            <a href="${inAppUrl}" style="display:inline-block;padding:8px 14px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;margin-right:8px;">View Job in CVez</a>
            ${
              safeDirectApply
                ? `<a href="${escapeHtml(
                    safeDirectApply
                  )}" style="display:inline-block;padding:8px 14px;background:#f1f5f9;color:#0f172a;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">Apply Directly ↗</a>`
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;padding:24px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#0f172a;margin:0 0 8px 0;">New CV-Matched Job Opportunities</h2>
      <p style="color:#334155;font-size:14px;line-height:1.5;margin:0 0 20px 0;">
        Hi ${greetingName}, we found <strong>${topJobs.length}</strong> new job match${topJobs.length > 1 ? 'es' : ''} tailored to <strong>${safeCvTitle}</strong>. Open any job in CVez to read the full description and apply:
      </p>
      ${jobCardsHtml}
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
        <a href="${baseUrl}/jobs" style="color:#2563eb;text-decoration:none;font-weight:600;">Open All Jobs in CVez</a>
        &nbsp;·&nbsp;
        <a href="${baseUrl}/jobs?tab=settings" style="color:#64748b;text-decoration:none;">Manage Alert Preferences / Turn Off Emails</a>
      </div>
    </div>
  `;

  const textLines = topJobs.map(
    (j, i) =>
      `${i + 1}. ${j.title} at ${j.company} (${j.location}) — ${j.matchScore}% Match\n   Open in CVez: ${baseUrl}/jobs?jobId=${encodeURIComponent(j.id)}`
  );
  const text = `Hi ${userName || 'there'},\n\nNew job matches for "${cvTitle}":\n\n${textLines.join('\n\n')}\n\nManage preferences: ${baseUrl}/jobs?tab=settings`;

  try {
    const fromAddress =
      env.SMTP_FROM && !env.SMTP_FROM.includes('.local')
        ? env.SMTP_FROM
        : env.SMTP_USER
          ? `"CVez Jobs" <${env.SMTP_USER}>`
          : 'noreply@cvmaker.local';

    await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      text,
      html,
    });
    console.log(`[JOB ALERT EMAIL SENT] ${topJobs.length} jobs emailed to ${to}`);
    return true;
  } catch (error: any) {
    console.error('Job Alert SMTP Error:', error?.message || error);
    return false;
  }
}

export const SUPPORT_EMAIL = 'cvezcveasy@gmail.com';
const FALLBACK_SUPPORT_EMAIL = 'altmansamual461@gmail.com';

export interface IssueReportPayload {
  name?: string;
  email?: string;
  category: string;
  subject: string;
  description: string;
  pageUrl?: string;
  userId?: string;
}

/**
 * Sends a user-submitted issue report directly to cvezcveasy@gmail.com,
 * falling back to configured SMTP_USER / altmansamual461@gmail.com if primary delivery fails.
 */
export async function sendIssueReportEmail(
  report: IssueReportPayload
): Promise<{ deliveredTo: string }> {
  const fromAddress =
    env.SMTP_FROM && !env.SMTP_FROM.includes('.local')
      ? env.SMTP_FROM
      : env.SMTP_USER
        ? `"CVez Support" <${env.SMTP_USER}>`
        : 'noreply@cvmaker.local';

  const safeCategory = escapeHtml(report.category);
  const safeSubject = escapeHtml(report.subject);
  const safeName = escapeHtml(report.name?.trim() || 'Anonymous User');
  const safeEmail = escapeHtml(report.email?.trim() || 'Not provided');
  const safePageUrl = escapeHtml(report.pageUrl?.trim() || 'Not specified');
  const safeUserId = escapeHtml(report.userId || 'Guest');
  const safeDescription = escapeHtml(report.description).replace(/\n/g, '<br/>');

  const mailSubject = `[CVez Issue: ${report.category}] ${report.subject}`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;padding:24px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
      <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#e0e7ff;color:#3730a3;font-size:12px;font-weight:bold;margin-bottom:12px;">
        ${safeCategory}
      </div>
      <h2 style="color:#0f172a;margin:0 0 16px 0;font-size:20px;">${safeSubject}</h2>
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:16px;color:#1e293b;font-size:14px;line-height:1.6;">
        ${safeDescription}
      </div>
      <table style="width:100%;font-size:12px;color:#475569;border-collapse:collapse;">
        <tr><td style="padding:4px 0;font-weight:bold;width:110px;">Reporter:</td><td>${safeName}</td></tr>
        <tr><td style="padding:4px 0;font-weight:bold;">Reply Email:</td><td>${safeEmail}</td></tr>
        <tr><td style="padding:4px 0;font-weight:bold;">User ID:</td><td>${safeUserId}</td></tr>
        <tr><td style="padding:4px 0;font-weight:bold;">Page URL:</td><td>${safePageUrl}</td></tr>
      </table>
    </div>
  `;

  const text = [
    `CVez Issue Report`,
    `Category: ${report.category}`,
    `Subject: ${report.subject}`,
    `Reporter: ${report.name?.trim() || 'Anonymous User'} (${report.email?.trim() || 'No email'})`,
    `User ID: ${report.userId || 'Guest'}`,
    `Page URL: ${report.pageUrl?.trim() || 'Not specified'}`,
    ``,
    `Details:`,
    report.description,
  ].join('\n');

  const primaryRecipient = SUPPORT_EMAIL;
  const fallbackRecipient = env.SMTP_USER?.trim() || FALLBACK_SUPPORT_EMAIL;

  // In unconfigured local dev environments, log the report instead of failing submission
  if (!env.SMTP_USER || !env.SMTP_PASS) {
    console.log(`[ISSUE REPORT DEV LOG -> ${primaryRecipient}]\n${text}`);
    return { deliveredTo: primaryRecipient };
  }

  try {
    await transporter.sendMail({
      from: fromAddress,
      to: primaryRecipient,
      replyTo: report.email?.trim() || undefined,
      subject: mailSubject,
      text,
      html,
    });
    console.log(`[ISSUE REPORT SENT] Delivered to ${primaryRecipient}`);
    return { deliveredTo: primaryRecipient };
  } catch (primaryErr: any) {
    console.error(`Issue report primary send to ${primaryRecipient} failed:`, primaryErr?.message || primaryErr);

    if (fallbackRecipient && fallbackRecipient.toLowerCase() !== primaryRecipient.toLowerCase()) {
      try {
        await transporter.sendMail({
          from: fromAddress,
          to: fallbackRecipient,
          replyTo: report.email?.trim() || undefined,
          subject: `[Fallback from ${primaryRecipient}] ${mailSubject}`,
          text,
          html,
        });
        console.log(`[ISSUE REPORT SENT FALLBACK] Delivered to ${fallbackRecipient}`);
        return { deliveredTo: fallbackRecipient };
      } catch (fallbackErr: any) {
        console.error(`Issue report fallback send to ${fallbackRecipient} failed:`, fallbackErr?.message || fallbackErr);
      }
    }

    throw internalError('Failed to send issue report email. Please email cvezcveasy@gmail.com directly.', 'EMAIL_SEND_FAILED');
  }
}
