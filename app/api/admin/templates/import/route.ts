import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth/middleware';
import { handleApiError, badRequest, conflict } from '@/lib/errors';
import { logAdminAction } from '@/lib/admin/audit';
import { enforceAdminRateLimit } from '@/lib/admin/rate-limit';
import { getBrowser, attachSsrfGuard } from '@/lib/export/browser';
import { renderCvHtml } from '@/lib/export/render-html';
import { extractDocxTemplateFromBuffer } from '@/lib/templates/docx-importer';
import { validateDocxZipMagicBytes } from '@/lib/security';
import { ALLOWED_FOLDERS, uploadBuffer } from '@/lib/cloudinary';
import { getTemplate } from '@/templates/registry';

export const dynamic = 'force-dynamic';

const MAX_DOCX_BYTES = 10 * 1024 * 1024; // 10 MB limit

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/**
 * Resolves a local disk path strictly within ./downloaded_templates to prevent
 * arbitrary file read / path traversal vulnerabilities.
 */
function resolveSafeLocalTemplatePath(rawPath: string): string {
  const allowedRoot = path.resolve(process.cwd(), 'downloaded_templates');
  const resolved = path.resolve(rawPath);
  if (!resolved.startsWith(allowedRoot + path.sep)) {
    throw badRequest(
      'Local filePath must reside inside the project downloaded_templates directory.',
      'INVALID_FILE_PATH'
    );
  }
  if (!resolved.toLowerCase().endsWith('.docx')) {
    throw badRequest('Only .docx Word template files are permitted.', 'INVALID_FILE_TYPE');
  }
  if (!fs.existsSync(resolved)) {
    throw badRequest('Template file not found in downloaded_templates directory.', 'FILE_NOT_FOUND');
  }
  return resolved;
}

/**
 * Renders the imported template directly via server-rendered HTML + Puppeteer SSRF guard
 * (never navigating to untrusted Host headers), and persists thumbnail to Cloudinary
 * or local dev thumbnails directory.
 */
async function generateAndStoreThumbnail(
  templateKey: string,
  sampleData: any,
  config: any
): Promise<string> {
  const html = await renderCvHtml({
    templateKey,
    data: sampleData,
    config,
  });

  let screenshotBuf: Buffer | null = null;
  try {
    const browser = await getBrowser();
    const page = await browser.newPage();
    try {
      await attachSsrfGuard(page);
      await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1.5 });
      await page.setContent(html, { waitUntil: 'load', timeout: 20000 });
      const shot = await page.screenshot({ type: 'png' });
      screenshotBuf = Buffer.from(shot);
    } finally {
      await page.close();
    }
  } catch (err) {
    console.warn('Puppeteer thumbnail capture skipped:', err);
  }

  if (screenshotBuf) {
    try {
      const uploaded = await uploadBuffer(screenshotBuf, {
        folder: ALLOWED_FOLDERS.TEMPLATE_THUMBS,
        publicId: `tpl-thumb-${templateKey}-${Date.now()}`,
        format: 'png',
      });
      return uploaded.url;
    } catch {
      // Fallback to local disk only in writable dev environments
      try {
        const thumbDir = path.join(process.cwd(), 'public', 'template-thumbnails');
        if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true });
        fs.writeFileSync(path.join(thumbDir, `${templateKey}.png`), screenshotBuf);
      } catch {
        // Ignore read-only serverless disk
      }
    }
  }

  return `/template-thumbnails/${templateKey}.png`;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin(req);
    enforceAdminRateLimit(admin.userId, true);

    const contentType = req.headers.get('content-type') || '';

    let templateName = '';
    let templateKey = '';
    let category = 'Modern';
    let isAts = false;
    let originalFileName = 'imported-template.docx';
    let docxBuffer: Buffer | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      templateName = ((formData.get('name') as string) || '').trim();
      templateKey = ((formData.get('key') as string) || '').trim();
      category = ((formData.get('category') as string) || 'Modern').trim() || 'Modern';
      isAts = formData.get('isAts') === 'true' || formData.get('isAtsFriendly') === 'true';

      const file = formData.get('file') as File | null;
      const diskPath = formData.get('filePath') as string | null;

      if (file && file.size > 0) {
        if (file.size > MAX_DOCX_BYTES) {
          throw badRequest('Word file exceeds maximum 10 MB size limit.', 'FILE_TOO_LARGE');
        }
        if (!file.name.toLowerCase().endsWith('.docx')) {
          throw badRequest('Only .docx Microsoft Word files are supported.', 'INVALID_FILE_TYPE');
        }
        originalFileName = file.name;
        docxBuffer = Buffer.from(await file.arrayBuffer());
      } else if (diskPath && diskPath.trim()) {
        const safePath = resolveSafeLocalTemplatePath(diskPath.trim());
        const stats = fs.statSync(safePath);
        if (stats.size > MAX_DOCX_BYTES) {
          throw badRequest('Word file exceeds maximum 10 MB size limit.', 'FILE_TOO_LARGE');
        }
        originalFileName = path.basename(safePath);
        docxBuffer = fs.readFileSync(safePath);
      } else {
        throw badRequest('Please upload a .docx file or select a valid template file.');
      }
    } else {
      const json = await req.json();
      templateName = (json.name || '').trim();
      templateKey = (json.key || '').trim();
      category = (json.category || 'Modern').trim() || 'Modern';
      isAts = Boolean(json.isAts || json.isAtsFriendly);
      const rawPath = (json.filePath || '').trim();

      if (!rawPath) {
        throw badRequest('A valid filePath is required.');
      }
      const safePath = resolveSafeLocalTemplatePath(rawPath);
      const stats = fs.statSync(safePath);
      if (stats.size > MAX_DOCX_BYTES) {
        throw badRequest('Word file exceeds maximum 10 MB size limit.', 'FILE_TOO_LARGE');
      }
      originalFileName = path.basename(safePath);
      docxBuffer = fs.readFileSync(safePath);
    }

    if (!docxBuffer || !validateDocxZipMagicBytes(docxBuffer)) {
      throw badRequest(
        'Invalid .docx file: signature mismatch. Please upload an authentic Word .docx document.',
        'INVALID_DOCX_SIGNATURE'
      );
    }

    if (!templateName) {
      throw badRequest('Template display name is required');
    }

    templateKey = slugify(templateKey || templateName);
    if (!templateKey || !/^[a-z0-9-]+$/.test(templateKey)) {
      throw badRequest('Invalid template slug key (letters, numbers, and hyphens only).');
    }

    // Protect built-in static templates from accidental key hijacking
    if (getTemplate(templateKey)) {
      throw conflict(
        `The key "${templateKey}" is reserved by a built-in template. Please choose a distinct slug key.`,
        'BUILTIN_KEY_CONFLICT'
      );
    }

    // 1. Extract layout, palette, font, media & sample data natively in Node.js (serverless safe)
    const extraction = extractDocxTemplateFromBuffer(docxBuffer, {
      templateKey,
      templateName: templateName.slice(0, 80),
      category: category.slice(0, 40),
      originalFileName,
      isAts,
    });

    // If embedded photo buffer was found, upload safely to Cloudinary so sample preview displays cleanly
    let uploadedPhotoUrl: string | null = extraction.photoDataUrl;
    if (extraction.photoBuffer && extraction.photoExt) {
      try {
        const uploadedPhoto = await uploadBuffer(extraction.photoBuffer, {
          folder: ALLOWED_FOLDERS.TEMPLATE_THUMBS,
          publicId: `tpl-photo-${templateKey}-${Date.now()}`,
          format: extraction.photoExt,
        });
        uploadedPhotoUrl = uploadedPhoto.url;
      } catch {
        // Keep safe inline dataUrl or sample fallback
      }
    }

    if (extraction.template.defaultConfig.showPhoto && uploadedPhotoUrl) {
      extraction.sampleData.basics.photoUrl = uploadedPhotoUrl;
    }

    const templateDef = {
      ...extraction.template,
      category,
      sampleData: extraction.sampleData,
      photoUrl: uploadedPhotoUrl,
    };

    // 2. Capture & persist display thumbnail cleanly (no untrusted Host navigation)
    const thumbnailUrl = await generateAndStoreThumbnail(
      templateKey,
      extraction.sampleData,
      {
        ...templateDef.defaultConfig,
        layoutHints: templateDef.layoutHints,
      }
    );

    // 3. Upsert into PostgreSQL templates table
    const maxOrderRows = await sql`
      SELECT COALESCE(MAX(display_order), 0) + 1 AS "nextOrder" FROM templates;
    `;
    const nextOrder = Number(maxOrderRows[0]?.nextOrder || 10);

    await sql`
      INSERT INTO templates (
        template_key,
        name,
        description,
        category,
        thumbnail_url,
        definition,
        is_active,
        display_order
      )
      VALUES (
        ${templateKey},
        ${templateName.slice(0, 80)},
        ${templateDef.description || 'Imported Word CV Template'},
        ${category.slice(0, 40)},
        ${thumbnailUrl},
        ${JSON.stringify(templateDef)}::jsonb,
        TRUE,
        ${nextOrder}
      )
      ON CONFLICT (template_key) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        category = EXCLUDED.category,
        definition = EXCLUDED.definition,
        thumbnail_url = EXCLUDED.thumbnail_url,
        is_active = TRUE,
        updated_at = now();
    `;

    // 4. Audit log
    try {
      await logAdminAction(admin.userId, 'import_template', 'template', templateKey, {
        name: templateName,
        category,
        columns: templateDef.layoutHints.columns,
        hasPhoto: templateDef.layoutHints.hasPhoto,
        sourceFile: originalFileName,
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      ok: true,
      message: `Template "${templateName}" imported successfully!`,
      data: {
        templateKey,
        name: templateName,
        category,
        thumbnailUrl,
        definition: templateDef,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
