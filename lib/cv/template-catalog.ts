import { sql } from '@/lib/db';
import { TEMPLATES, templateSupportsPhoto } from '@/templates/registry';

export interface CatalogTemplateItem {
  key: string;
  name: string;
  description: string;
  category: string;
  isAts: boolean;
  supportsPhoto: boolean;
  sampleUrl: string;
  thumbnailUrl: string;
  columns: number;
  supportedSections: string[];
}

/**
 * Loads the complete active template catalog by merging built-in TEMPLATES registry
 * with active PostgreSQL template records (including any custom admin-imported templates),
 * so new code templates appear immediately even before running seed scripts, while
 * respecting any admin deactivation toggles in DB.
 */
export async function getMergedTemplateCatalog(): Promise<CatalogTemplateItem[]> {
  const dbRowsByKey = new Map<string, any>();

  try {
    const rows = await sql`
      SELECT
        template_key AS "key",
        name,
        description,
        category,
        thumbnail_url AS "thumbnailUrl",
        definition,
        is_active AS "isActive",
        display_order AS "displayOrder"
      FROM templates
      ORDER BY display_order ASC, created_at ASC;
    `;
    for (const r of rows || []) {
      dbRowsByKey.set(r.key, r);
    }
  } catch {
    // Graceful fallback to static registry if DB unavailable
  }

  const catalog: CatalogTemplateItem[] = [];
  const seenKeys = new Set<string>();

  // 1. Add all registry templates (unless explicitly deactivated in DB)
  for (const t of TEMPLATES) {
    seenKeys.add(t.key);
    const dbRow = dbRowsByKey.get(t.key);
    if (dbRow && dbRow.isActive === false) {
      continue;
    }

    const def = dbRow?.definition || t;
    const category = dbRow?.category || t.category;
    const columns = def?.layoutHints?.columns ?? t.layoutHints?.columns ?? 1;
    const supportsPhoto =
      def?.defaultConfig?.showPhoto !== undefined
        ? Boolean(def.defaultConfig.showPhoto)
        : templateSupportsPhoto(t.key);

    catalog.push({
      key: t.key,
      name: dbRow?.name || t.name,
      description: dbRow?.description || t.description,
      category,
      isAts:
        category === 'ATS' ||
        category === 'USA' ||
        category === 'UK' ||
        category === 'Simple' ||
        columns === 1,
      supportsPhoto,
      sampleUrl: `/api/templates/${t.key}/sample-preview`,
      thumbnailUrl: dbRow?.thumbnailUrl || `/template-thumbnails/${t.key}.png`,
      columns,
      supportedSections: def?.supportedSections || t.supportedSections || [],
    });
  }

  // 2. Append any custom active DB templates not in static registry
  for (const [key, dbRow] of Array.from(dbRowsByKey.entries())) {
    if (seenKeys.has(key) || dbRow.isActive === false) continue;
    const def = dbRow.definition || {};
    const columns = def?.layoutHints?.columns ?? 1;
    const supportsPhoto = Boolean(def?.defaultConfig?.showPhoto);

    catalog.push({
      key,
      name: dbRow.name,
      description: dbRow.description || '',
      category: dbRow.category || 'Modern',
      isAts: dbRow.category === 'ATS' || columns === 1,
      supportsPhoto,
      sampleUrl: `/api/templates/${key}/sample-preview`,
      thumbnailUrl: dbRow.thumbnailUrl || `/template-thumbnails/${key}.png`,
      columns,
      supportedSections: def?.supportedSections || [],
    });
  }

  return catalog;
}
