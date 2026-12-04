import fs from 'fs';
import path from 'path';
import { sql } from '@/lib/db';
import { getBrowser, attachSsrfGuard } from '@/lib/export/browser';
import { renderCvHtml } from '@/lib/export/render-html';
import { ALLOWED_FOLDERS, uploadBuffer } from '@/lib/cloudinary';
import { getTemplate, TEMPLATES } from '@/templates/registry';
import { getSampleDataForTemplate } from '@/lib/cv/sample-data';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AdminTemplateDbRow {
  id: string;
  template_key: string;
  name: string;
  description: string | null;
  category: string;
  thumbnail_url: string | null;
  thumbnail_public_id: string | null;
  definition: any;
  is_active: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

/**
 * Resolves an admin template identifier (UUID, `builtin:<key>`, or `<key>`)
 * to its PostgreSQL `templates` row. If it is a built-in registry template
 * without a DB row yet, automatically inserts it so admin toggles/edits persist.
 */
export async function resolveOrSeedAdminTemplateRow(
  idOrKey: string
): Promise<AdminTemplateDbRow | null> {
  if (UUID_REGEX.test(idOrKey)) {
    const rows = await sql`
      SELECT id, template_key, name, description, category, thumbnail_url, thumbnail_public_id, definition, is_active, display_order, created_at, updated_at
      FROM templates
      WHERE id = ${idOrKey}
      LIMIT 1;
    `;
    return (rows?.[0] as AdminTemplateDbRow) || null;
  }

  const normalizedKey = idOrKey.startsWith('builtin:')
    ? idOrKey.slice('builtin:'.length)
    : idOrKey;

  const existing = await sql`
    SELECT id, template_key, name, description, category, thumbnail_url, thumbnail_public_id, definition, is_active, display_order, created_at, updated_at
    FROM templates
    WHERE template_key = ${normalizedKey}
    LIMIT 1;
  `;
  if (existing && existing.length > 0) {
    return existing[0] as AdminTemplateDbRow;
  }

  const staticDef = getTemplate(normalizedKey);
  if (!staticDef) {
    return null;
  }

  const registryIdx = TEMPLATES.findIndex((t) => t.key === normalizedKey);
  const displayOrder = registryIdx >= 0 ? registryIdx + 1 : 999;

  const inserted = await sql`
    INSERT INTO templates (
      template_key,
      name,
      description,
      category,
      definition,
      is_active,
      display_order
    ) VALUES (
      ${staticDef.key},
      ${staticDef.name},
      ${staticDef.description},
      ${staticDef.category},
      ${JSON.stringify({
        sourceFile: staticDef.sourceFile,
        supportedSections: staticDef.supportedSections,
        defaultConfig: staticDef.defaultConfig,
        layoutHints: staticDef.layoutHints || { columns: 1, hasSidebar: false, headerStyle: 'left' },
      })}::jsonb,
      TRUE,
      ${displayOrder}
    )
    ON CONFLICT (template_key) DO UPDATE SET
      updated_at = now()
    RETURNING id, template_key, name, description, category, thumbnail_url, thumbnail_public_id, definition, is_active, display_order, created_at, updated_at;
  `;

  return (inserted?.[0] as AdminTemplateDbRow) || null;
}

/**
 * Renders the template with Puppeteer/Chromium into an A4 PNG thumbnail and uploads to Cloudinary
 * (or saves into /public/template-thumbnails on non-serverless hosts if Cloudinary fails).
 * Returns `captured: false` if Chromium screenshot failed so UI gracefully uses live HTML preview.
 */
export async function captureAndUploadTemplateThumbnail(params: {
  templateKey: string;
  data?: any;
  config?: any;
}): Promise<{ url: string | null; publicId: string | null; captured: boolean }> {
  const { templateKey, data, config } = params;
  const staticDef = getTemplate(templateKey);
  const baseData =
    data && data.basics?.fullName
      ? data
      : getSampleDataForTemplate(templateKey);
  const effectiveConfig = {
    fontFamily: 'Inter',
    fontSizePt: 10,
    primaryColor: '#1e3a8a',
    spacingScale: 1,
    showPhoto: false,
    pageSize: 'A4',
    ...(staticDef?.defaultConfig || {}),
    ...(config || {}),
    layoutHints: {
      ...(staticDef?.layoutHints || {}),
      ...(config?.layoutHints || {}),
    },
  };

  // Inline relative/default sample photo so Chromium `setContent` on about:blank renders photo reliably
  let resolvedPhotoUrl = baseData?.basics?.photoUrl || '';
  if (effectiveConfig.showPhoto && (!resolvedPhotoUrl || resolvedPhotoUrl.startsWith('/'))) {
    const relPath = resolvedPhotoUrl ? resolvedPhotoUrl.replace(/^\/+/, '') : 'adeel-profile.png';
    const localPhotoPath = path.join(process.cwd(), 'public', relPath);
    const fallbackPhotoPath = path.join(process.cwd(), 'public', 'adeel-profile.png');
    const chosen = fs.existsSync(localPhotoPath)
      ? localPhotoPath
      : fs.existsSync(fallbackPhotoPath)
      ? fallbackPhotoPath
      : null;
    if (chosen) {
      try {
        const ext = path.extname(chosen).toLowerCase().replace('.', '');
        const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
        const b64 = fs.readFileSync(chosen).toString('base64');
        resolvedPhotoUrl = `data:${mime};base64,${b64}`;
      } catch {
        // ignore
      }
    }
  }
  const effectiveData = {
    ...baseData,
    basics: {
      ...(baseData?.basics || {}),
      ...(resolvedPhotoUrl ? { photoUrl: resolvedPhotoUrl } : {}),
    },
  };

  let screenshotBuf: Buffer | null = null;
  let browser: any = null;
  try {
    const cvHtml = renderCvHtml({
      templateKey,
      data: effectiveData,
      config: effectiveConfig,
    });
    const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>html,body{margin:0;padding:0;background:#fff;width:794px;height:1123px;overflow:hidden;box-sizing:border-box;}</style></head><body>${cvHtml}</body></html>`;

    browser = await getBrowser();
    const page = await browser.newPage();
    await attachSsrfGuard(page);
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1.5 });
    await page.setContent(fullHtml, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await new Promise((r) => setTimeout(r, 150));

    const taken = await page.screenshot({
      type: 'png',
      clip: { x: 0, y: 0, width: 794, height: 1123 },
    });
    await page.close();
    screenshotBuf = Buffer.isBuffer(taken) ? taken : Buffer.from(taken as any);
  } catch {
    screenshotBuf = null;
  }

  if (!screenshotBuf || screenshotBuf.length === 0) {
    return { url: null, publicId: null, captured: false };
  }

  // Try Cloudinary first so thumbnails work on Vercel & across deploys
  try {
    const uploaded = await uploadBuffer(screenshotBuf, {
      folder: ALLOWED_FOLDERS.TEMPLATE_THUMBS,
      publicId: `tpl-thumb-${templateKey}-${Date.now()}`,
      format: 'png',
    });
    return { url: uploaded.url, publicId: uploaded.publicId, captured: true };
  } catch {
    // Fallback to local public/template-thumbnails only when filesystem is writable
    if (process.env.VERCEL !== '1') {
      try {
        const thumbDir = path.join(process.cwd(), 'public', 'template-thumbnails');
        if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true });
        const outPath = path.join(thumbDir, `${templateKey}.png`);
        fs.writeFileSync(outPath, screenshotBuf);
        return {
          url: `/template-thumbnails/${templateKey}.png?v=${Date.now()}`,
          publicId: null,
          captured: true,
        };
      } catch {
        // Ignore read-only FS errors
      }
    }
  }

  return { url: null, publicId: null, captured: false };
}
