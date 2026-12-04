import { sql } from '@/lib/db';
import { TEMPLATES, getTemplate, templateSupportsPhoto } from '@/templates/registry';
import type { TemplateDefinition } from '@/types';

/**
 * Resolves a template definition by key from either the static code registry
 * or an active imported template record stored in PostgreSQL.
 */
export async function resolveTemplateDefinition(
  templateKey: string,
  options?: { includeInactive?: boolean }
): Promise<TemplateDefinition | undefined> {
  const staticDef = getTemplate(templateKey);

  try {
    const rows = await sql`
      SELECT template_key, name, description, category, definition, is_active
      FROM templates
      WHERE template_key = ${templateKey}
      LIMIT 1;
    `;
    const row = rows?.[0];
    if (row) {
      if (row.is_active === false && !options?.includeInactive) {
        return undefined;
      }

      const rawDef = (
        typeof row.definition === 'string'
          ? JSON.parse(row.definition)
          : row.definition || {}
      ) as any;

      if (staticDef) {
        return {
          ...staticDef,
          name: row.name || staticDef.name,
          description: row.description ?? staticDef.description,
          category: (row.category || staticDef.category) as TemplateDefinition['category'],
          supportedSections:
            Array.isArray(rawDef.supportedSections) && rawDef.supportedSections.length > 0
              ? rawDef.supportedSections
              : staticDef.supportedSections,
          defaultConfig: {
            ...staticDef.defaultConfig,
            ...(rawDef.defaultConfig || {}),
          },
          layoutHints: {
            ...(staticDef.layoutHints || {}),
            ...(rawDef.layoutHints || {}),
          },
        } as TemplateDefinition;
      }

      return {
        key: row.template_key,
        name: row.name || templateKey,
        description: row.description || rawDef.description || 'Imported CV Template',
        category: row.category || rawDef.category || 'Modern',
        sourceFile: rawDef.sourceFile || '',
        supportedSections: rawDef.supportedSections || [
          'experience',
          'education',
          'skills',
          'projects',
          'strengths',
          'certifications',
          'languages',
          'interests',
          'references',
          'awards',
          'custom',
        ],
        defaultConfig: {
          fontFamily: rawDef?.defaultConfig?.fontFamily || 'Inter',
          fontSizePt: Number(rawDef?.defaultConfig?.fontSizePt || 10),
          primaryColor: rawDef?.defaultConfig?.primaryColor || '#1E40AF',
          spacingScale: Number(rawDef?.defaultConfig?.spacingScale || 1.0),
          showPhoto: Boolean(rawDef?.defaultConfig?.showPhoto),
          pageSize: rawDef?.defaultConfig?.pageSize === 'LETTER' ? 'LETTER' : 'A4',
        },
        layoutHints: rawDef?.layoutHints || {
          columns: 2,
          hasSidebar: true,
          headerStyle: 'left',
        },
      } as TemplateDefinition;
    }
  } catch {
    // Fallback to static registry on DB hiccup when staticDef exists
  }

  return staticDef;
}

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
  defaultConfig?: Record<string, any>;
  layoutHints?: Record<string, any>;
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
      defaultConfig: def?.defaultConfig || t.defaultConfig,
      layoutHints: def?.layoutHints || t.layoutHints,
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
      defaultConfig: def?.defaultConfig,
      layoutHints: def?.layoutHints,
    });
  }

  return catalog;
}
