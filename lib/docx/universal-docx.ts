import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  ImageRun,
  convertMillimetersToTwip,
  BorderStyle,
  ShadingType,
  VerticalAlign,
} from 'docx';
import type { DocxRenderContext } from './types';
import {
  cleanHex,
  tintColorHex,
  formatDateRange,
  formatSingleDate,
  fetchImageBuffer,
  detectImageType,
  NO_TABLE_BORDERS,
} from './common';
import { PREMIUM_BLUEPRINTS, type PremiumBlueprint } from '@/templates/premium-80-catalog';
import type { TemplateDefinition } from '@/types';

const DARK_LEFT_SIDEBAR_KEYS = new Set([
  'navy-executive-sidebar',
  'creative-profile',
  'berlin-euro-modern',
  'trades-hospitality-pro',
  'management-consultant',
]);

const RIGHT_SIDEBAR_KEYS = new Set([
  'jobhire-creative',
  'executive-modern-photo',
  'teal-minimalist',
  'studio-designer-portfolio',
  'bold-editorial-magazine',
]);

const BANNER_KEYS = new Set([
  'clean-photo-starter',
  'dubai-gulf-executive',
  'tokyo-asia-structured',
  'legal-healthcare-formal',
  'split-banner-modern',
]);

function isDarkHex(hex6: string): boolean {
  const clean = cleanHex(hex6, 'FFFFFF');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55;
}

function splitDescriptionLines(text?: string | null): string[] {
  if (!text) return [];
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.replace(/^[•▸◆▪—\-*]+\s*/, '').trim())
    .filter(Boolean);
}

interface ResolvedDocxLayout {
  columns: 1 | 2;
  sidebarSide: 'left' | 'right';
  sidebarPct: number;
  sidebarBgHex: string;
  headerStyle: 'left' | 'centered' | 'banner';
  bulletChar: string;
  headingUppercase: boolean;
}

function resolveDocxLayout(
  templateKey: string,
  config: any,
  templateDef?: TemplateDefinition | null
): ResolvedDocxLayout {
  const bp: Partial<PremiumBlueprint> = PREMIUM_BLUEPRINTS[templateKey] || {};
  const hints: any = config?.layoutHints || templateDef?.layoutHints || {};
  const primaryHex = cleanHex(config?.primaryColor || templateDef?.defaultConfig?.primaryColor, '1E40AF');

  let columns: 1 | 2 = 1;
  let sidebarSide: 'left' | 'right' = 'left';
  let sidebarPct = 34;
  let sidebarBgHex = tintColorHex(primaryHex, 0.08);
  let headerStyle: 'left' | 'centered' | 'banner' = 'left';

  if (bp.layoutMode) {
    if (bp.layoutMode === 'split-sidebar-left' || bp.layoutMode === 'split-sidebar-right') {
      columns = 2;
      sidebarSide = bp.layoutMode === 'split-sidebar-left' ? 'left' : 'right';
      sidebarPct = 34;
      if (bp.sidebarBgStyle === 'solid-dark') {
        sidebarBgHex = cleanHex(bp.accentSecondary, '0F172A');
      } else if (bp.sidebarBgStyle === 'solid-primary') {
        sidebarBgHex = primaryHex;
      } else if (bp.sidebarBgStyle === 'warm-cream') {
        sidebarBgHex = 'FAF7F2';
      } else if (bp.sidebarBgStyle === 'bordered') {
        sidebarBgHex = 'F8FAFC';
      } else {
        sidebarBgHex = tintColorHex(primaryHex, 0.08);
      }
    } else if (bp.layoutMode === 'top-banner' || bp.layoutMode === 'gradient-hero' || bp.layoutMode === 'ribbon-header') {
      columns = 1;
      headerStyle = 'banner';
    } else if (bp.headerAlign === 'center') {
      columns = 1;
      headerStyle = 'centered';
    } else {
      columns = (hints.columns === 2 || hints.hasSidebar) ? 2 : 1;
      headerStyle = hints.headerStyle || 'left';
    }
  } else if (DARK_LEFT_SIDEBAR_KEYS.has(templateKey)) {
    columns = 2;
    sidebarSide = 'left';
    sidebarPct = 34;
    sidebarBgHex =
      templateKey === 'navy-executive-sidebar'
        ? '0F2B46'
        : templateKey === 'trades-hospitality-pro' || templateKey === 'management-consultant'
          ? primaryHex
          : tintColorHex(primaryHex, 0.1);
  } else if (RIGHT_SIDEBAR_KEYS.has(templateKey)) {
    columns = 2;
    sidebarSide = 'right';
    sidebarPct = 36;
    sidebarBgHex = tintColorHex(primaryHex, 0.08);
  } else if (BANNER_KEYS.has(templateKey)) {
    columns = 1;
    headerStyle = 'banner';
  } else if (hints.columns === 2 || hints.hasSidebar) {
    columns = 2;
    const parts = String(hints.columnRatio || '').split('/').map((n) => parseInt(n.trim(), 10));
    if (hints.sidebarSide === 'left' || (parts.length === 2 && parts[0] < parts[1])) {
      sidebarSide = 'left';
      sidebarPct = parts.length === 2 && parts[0] >= 22 && parts[0] <= 45 ? parts[0] : 34;
    } else {
      sidebarSide = 'right';
      sidebarPct = parts.length === 2 && parts[1] >= 22 && parts[1] <= 45 ? parts[1] : 36;
    }
    sidebarBgHex = hints.sidebarBg
      ? cleanHex(hints.sidebarBg, tintColorHex(primaryHex, 0.08))
      : tintColorHex(primaryHex, 0.08);
  } else {
    columns = 1;
    headerStyle = hints.headerStyle === 'centered' ? 'centered' : hints.headerStyle === 'banner' ? 'banner' : 'left';
  }

  return {
    columns,
    sidebarSide,
    sidebarPct,
    sidebarBgHex,
    headerStyle,
    bulletChar: bp.bulletChar || '•',
    headingUppercase: config?.headingStyle !== 'capitalize',
  };
}

function buildSectionHeading(
  title: string,
  accentHex: string,
  fontFamily: string,
  baseHalfPt: number,
  uppercase: boolean,
  isDarkSurface: boolean
): Paragraph {
  const displayTitle = uppercase ? title.toUpperCase() : title;
  const headingColor = isDarkSurface ? 'FFFFFF' : accentHex;
  const ruleColor = isDarkSurface ? '93C5FD' : accentHex;

  return new Paragraph({
    spacing: { before: 150, after: 65 },
    border: {
      bottom: {
        color: ruleColor,
        space: 2,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
    children: [
      new TextRun({
        text: displayTitle,
        bold: true,
        font: fontFamily,
        size: baseHalfPt + 2,
        color: headingColor,
      }),
    ],
  });
}

function renderSectionParagraphs(
  section: any,
  accentHex: string,
  fontFamily: string,
  baseHalfPt: number,
  bulletChar: string,
  isDarkSurface: boolean,
  showSkillLevels: boolean
): Paragraph[] {
  const items = Array.isArray(section?.items) ? section.items : [];
  if (items.length === 0) return [];

  const titleTextColor = isDarkSurface ? 'FFFFFF' : '0F172A';
  const bodyTextColor = isDarkSurface ? 'E2E8F0' : '334155';
  const mutedTextColor = isDarkSurface ? 'CBD5E1' : '64748B';
  const accentTextColor = isDarkSurface ? '93C5FD' : accentHex;

  const out: Paragraph[] = [
    buildSectionHeading(section.title || section.type, accentHex, fontFamily, baseHalfPt, true, isDarkSurface),
  ];

  const stype = section.type;

  if (stype === 'experience') {
    for (const item of items) {
      const dateStr = formatDateRange(item.startDate, item.endDate, Boolean(item.current));
      out.push(
        new Paragraph({
          spacing: { before: 55, after: 15 },
          children: [
            new TextRun({ text: item.role || '', bold: true, font: fontFamily, size: baseHalfPt, color: titleTextColor }),
            ...(item.company
              ? [new TextRun({ text: `  @ ${item.company}`, font: fontFamily, size: baseHalfPt, color: accentTextColor, bold: true })]
              : []),
            ...(dateStr
              ? [new TextRun({ text: `   |   ${dateStr}`, font: fontFamily, size: baseHalfPt - 2, color: mutedTextColor })]
              : []),
          ],
        })
      );
      if (item.location) {
        out.push(
          new Paragraph({
            spacing: { after: 20 },
            children: [new TextRun({ text: item.location, italics: true, font: fontFamily, size: baseHalfPt - 3, color: mutedTextColor })],
          })
        );
      }
      for (const line of splitDescriptionLines(item.description)) {
        out.push(
          new Paragraph({
            spacing: { after: 25 },
            indent: { left: 220 },
            children: [
              new TextRun({ text: `${bulletChar} `, bold: true, font: fontFamily, size: baseHalfPt - 1, color: accentTextColor }),
              new TextRun({ text: line, font: fontFamily, size: baseHalfPt - 1, color: bodyTextColor }),
            ],
          })
        );
      }
    }
    return out;
  }

  if (stype === 'education') {
    for (const item of items) {
      const dateStr = formatDateRange(item.startDate, item.endDate, Boolean(item.current));
      out.push(
        new Paragraph({
          spacing: { before: 50, after: 15 },
          children: [
            new TextRun({
              text: `${item.degree || ''}${item.field ? ` in ${item.field}` : ''}`,
              bold: true,
              font: fontFamily,
              size: baseHalfPt,
              color: titleTextColor,
            }),
            ...(dateStr
              ? [new TextRun({ text: `   |   ${dateStr}`, font: fontFamily, size: baseHalfPt - 2, color: mutedTextColor })]
              : []),
          ],
        })
      );
      out.push(
        new Paragraph({
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: `${item.institution || ''}${item.location ? ` · ${item.location}` : ''}`,
              font: fontFamily,
              size: baseHalfPt - 1,
              color: accentTextColor,
            }),
          ],
        })
      );
      for (const line of splitDescriptionLines(item.description)) {
        out.push(
          new Paragraph({
            spacing: { after: 20 },
            indent: { left: 200 },
            children: [new TextRun({ text: `${bulletChar} ${line}`, font: fontFamily, size: baseHalfPt - 2, color: bodyTextColor })],
          })
        );
      }
    }
    return out;
  }

  if (stype === 'skills') {
    const hasDetailed = items.some((i: any) => i.description && String(i.description).trim().length > 0);
    if (!hasDetailed && !isDarkSurface) {
      const textRuns: TextRun[] = [];
      items.forEach((s: any, idx: number) => {
        const label = showSkillLevels && s.level ? `${s.name} (${s.level})` : s.name;
        textRuns.push(new TextRun({ text: label, font: fontFamily, size: baseHalfPt - 1, color: bodyTextColor }));
        if (idx < items.length - 1) {
          textRuns.push(new TextRun({ text: '  •  ', font: fontFamily, size: baseHalfPt - 1, color: accentTextColor }));
        }
      });
      out.push(new Paragraph({ spacing: { before: 30, after: 45 }, children: textRuns }));
    } else {
      for (const s of items) {
        out.push(
          new Paragraph({
            spacing: { before: 25, after: 20 },
            children: [
              new TextRun({ text: `${bulletChar} `, bold: true, font: fontFamily, size: baseHalfPt - 1, color: accentTextColor }),
              new TextRun({ text: s.name || '', bold: true, font: fontFamily, size: baseHalfPt - 1, color: titleTextColor }),
              ...(showSkillLevels && s.level
                ? [new TextRun({ text: ` (${s.level})`, font: fontFamily, size: baseHalfPt - 2, color: mutedTextColor })]
                : []),
              ...(s.description
                ? [new TextRun({ text: `: ${s.description}`, font: fontFamily, size: baseHalfPt - 2, color: bodyTextColor })]
                : []),
            ],
          })
        );
      }
    }
    return out;
  }

  if (stype === 'languages') {
    for (const l of items) {
      out.push(
        new Paragraph({
          spacing: { after: 25 },
          children: [
            new TextRun({ text: `${bulletChar} `, font: fontFamily, size: baseHalfPt - 1, color: accentTextColor }),
            new TextRun({ text: l.name || '', bold: true, font: fontFamily, size: baseHalfPt - 1, color: titleTextColor }),
            ...(l.proficiency
              ? [new TextRun({ text: ` — ${l.proficiency}`, font: fontFamily, size: baseHalfPt - 2, color: mutedTextColor })]
              : []),
          ],
        })
      );
    }
    return out;
  }

  if (stype === 'projects') {
    for (const p of items) {
      const dateStr = formatDateRange(p.startDate, p.endDate, false);
      out.push(
        new Paragraph({
          spacing: { before: 45, after: 15 },
          children: [
            new TextRun({ text: p.name || '', bold: true, font: fontFamily, size: baseHalfPt, color: titleTextColor }),
            ...(dateStr ? [new TextRun({ text: `  (${dateStr})`, font: fontFamily, size: baseHalfPt - 2, color: mutedTextColor })] : []),
          ],
        })
      );
      if (p.url) {
        out.push(
          new Paragraph({
            spacing: { after: 15 },
            children: [new TextRun({ text: p.url, font: fontFamily, size: baseHalfPt - 2, color: accentTextColor })],
          })
        );
      }
      for (const line of splitDescriptionLines(p.description)) {
        out.push(
          new Paragraph({
            spacing: { after: 20 },
            indent: { left: 200 },
            children: [new TextRun({ text: `${bulletChar} ${line}`, font: fontFamily, size: baseHalfPt - 1, color: bodyTextColor })],
          })
        );
      }
    }
    return out;
  }

  if (stype === 'certifications') {
    for (const c of items) {
      out.push(
        new Paragraph({
          spacing: { after: 25 },
          children: [
            new TextRun({ text: `${bulletChar} `, font: fontFamily, size: baseHalfPt - 1, color: accentTextColor }),
            new TextRun({ text: c.name || '', bold: true, font: fontFamily, size: baseHalfPt - 1, color: titleTextColor }),
            ...(c.issuer ? [new TextRun({ text: ` · ${c.issuer}`, font: fontFamily, size: baseHalfPt - 2, color: bodyTextColor })] : []),
            ...(c.date ? [new TextRun({ text: ` (${formatSingleDate(c.date)})`, font: fontFamily, size: baseHalfPt - 2, color: mutedTextColor })] : []),
          ],
        })
      );
    }
    return out;
  }

  // strengths, interests, awards, references, custom
  for (const item of items) {
    const label = item.title || item.name || '';
    const sub = item.description || (item.company ? `${item.relationship || ''} @ ${item.company}` : '');
    if (!label && !sub) continue;
    out.push(
      new Paragraph({
        spacing: { after: 30 },
        children: [
          new TextRun({ text: `${bulletChar} `, bold: true, font: fontFamily, size: baseHalfPt - 1, color: accentTextColor }),
          new TextRun({ text: label, bold: true, font: fontFamily, size: baseHalfPt - 1, color: titleTextColor }),
          ...(sub ? [new TextRun({ text: ` — ${sub}`, font: fontFamily, size: baseHalfPt - 2, color: bodyTextColor })] : []),
        ],
      })
    );
  }

  return out;
}

/**
 * Layout-accurate Universal Word (.docx) Generator for all 108+ built-in and imported templates.
 * Matches left/right sidebars, dark/light shading, banner headers, photo sizing, typography, and empty-section filtering.
 */
export async function generateUniversalDocx(
  templateKey: string,
  ctx: DocxRenderContext,
  templateDef?: TemplateDefinition | null
): Promise<Buffer> {
  const { data, config } = ctx;
  const { basics, sections } = data;
  const primaryHex = cleanHex(config.primaryColor, '1E40AF');
  const fontFamily = config.fontFamily || 'Arial';
  const basePt = Math.min(12, Math.max(8.5, Number(config.fontSizePt || 9.5)));
  const baseHalfPt = Math.round(basePt * 2);
  const showSkillLevels = (config as any).showSkillLevels !== false;

  const layout = resolveDocxLayout(templateKey, config, templateDef);
  const headlineText = (basics as any).headline || (basics as any).title || '';

  const showPhoto = config.showPhoto !== false && Boolean(basics.photoUrl);
  let photoBuffer: Buffer | null = null;
  if (showPhoto) {
    try {
      photoBuffer = await fetchImageBuffer(basics.photoUrl);
    } catch {
      photoBuffer = null;
    }
  }

  const visibleSections = (sections || []).filter(
    (s: any) => s && s.visible !== false && Array.isArray(s.items) && s.items.length > 0
  );

  const pageWidthMm = config.pageSize === 'LETTER' ? 215.9 : 210;
  const pageHeightMm = config.pageSize === 'LETTER' ? 279.4 : 297;
  const marginMm = layout.columns === 2 ? 10 : 14;
  const printableWidthTwips = convertMillimetersToTwip(pageWidthMm - marginMm * 2);

  const contactItems = [
    basics.location ? `Location: ${basics.location}` : '',
    basics.phone ? `Phone: ${basics.phone}` : '',
    basics.email ? `Email: ${basics.email}` : '',
    basics.linkedin ? basics.linkedin.replace(/^https?:\/\/(www\.)?/, '') : '',
    basics.website ? basics.website.replace(/^https?:\/\/(www\.)?/, '') : '',
  ].filter(Boolean);

  // =========================================================================
  // CASE 1: TWO-COLUMN SIDEBAR LAYOUT (Left OR Right Sidebar, exact dark/light contrast)
  // =========================================================================
  if (layout.columns === 2) {
    const sidebarIsDark = isDarkHex(layout.sidebarBgHex);
    const sidebarTitleCol = sidebarIsDark ? 'FFFFFF' : '0F172A';
    const sidebarTextCol = sidebarIsDark ? 'E2E8F0' : '334155';
    const sidebarMutedCol = sidebarIsDark ? 'CBD5E1' : '64748B';

    const sidebarTypes = new Set(['skills', 'languages', 'certifications', 'strengths', 'interests']);
    const sidebarSections = visibleSections.filter((s: any) => sidebarTypes.has(s.type));
    const mainSections = visibleSections.filter((s: any) => !sidebarTypes.has(s.type));

    const sidebarChildren: Paragraph[] = [];

    if (photoBuffer) {
      sidebarChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 40, after: 120 },
          children: [
            new ImageRun({
              type: detectImageType(photoBuffer),
              data: photoBuffer,
              transformation: { width: 82, height: 94 },
            }),
          ],
        })
      );
    }

    if (contactItems.length > 0) {
      sidebarChildren.push(
        buildSectionHeading('Contact', primaryHex, fontFamily, baseHalfPt, true, sidebarIsDark)
      );
      for (const cLine of contactItems) {
        sidebarChildren.push(
          new Paragraph({
            spacing: { after: 35 },
            children: [
              new TextRun({ text: cLine, font: fontFamily, size: baseHalfPt - 2, color: sidebarTextCol }),
            ],
          })
        );
      }
    }

    for (const sec of sidebarSections) {
      sidebarChildren.push(
        ...renderSectionParagraphs(sec, primaryHex, fontFamily, baseHalfPt, layout.bulletChar, sidebarIsDark, showSkillLevels)
      );
    }

    if (sidebarChildren.length === 0) {
      sidebarChildren.push(new Paragraph({ text: '' }));
    }

    const mainChildren: Paragraph[] = [
      new Paragraph({
        spacing: { before: 20, after: headlineText ? 20 : 60 },
        children: [
          new TextRun({
            text: basics.fullName || '',
            bold: true,
            font: fontFamily,
            size: 40,
            color: '0F172A',
          }),
        ],
      }),
    ];

    if (headlineText) {
      mainChildren.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: headlineText,
              bold: true,
              font: fontFamily,
              size: baseHalfPt + 3,
              color: primaryHex,
            }),
          ],
        })
      );
    }

    if (basics.summary && basics.summary.trim()) {
      mainChildren.push(
        buildSectionHeading('Profile Summary', primaryHex, fontFamily, baseHalfPt, true, false),
        new Paragraph({
          spacing: { before: 30, after: 80 },
          children: [
            new TextRun({
              text: basics.summary.trim(),
              font: fontFamily,
              size: baseHalfPt - 1,
              color: '334155',
            }),
          ],
        })
      );
    }

    for (const sec of mainSections) {
      mainChildren.push(
        ...renderSectionParagraphs(sec, primaryHex, fontFamily, baseHalfPt, layout.bulletChar, false, showSkillLevels)
      );
    }

    const sidebarTwips = Math.round((printableWidthTwips * layout.sidebarPct) / 100);
    const mainTwips = printableWidthTwips - sidebarTwips;

    const sidebarCell = new TableCell({
      width: { size: sidebarTwips, type: WidthType.DXA },
      verticalAlign: VerticalAlign.TOP,
      shading: { type: ShadingType.SOLID, fill: layout.sidebarBgHex, color: layout.sidebarBgHex },
      margins: { top: 220, bottom: 220, left: 200, right: 200 },
      children: sidebarChildren,
    });

    const mainCell = new TableCell({
      width: { size: mainTwips, type: WidthType.DXA },
      verticalAlign: VerticalAlign.TOP,
      margins: { top: 220, bottom: 220, left: 240, right: 180 },
      children: mainChildren,
    });

    const rowCells = layout.sidebarSide === 'left' ? [sidebarCell, mainCell] : [mainCell, sidebarCell];

    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              size: {
                width: convertMillimetersToTwip(pageWidthMm),
                height: convertMillimetersToTwip(pageHeightMm),
              },
              margin: {
                top: convertMillimetersToTwip(marginMm),
                bottom: convertMillimetersToTwip(marginMm),
                left: convertMillimetersToTwip(marginMm),
                right: convertMillimetersToTwip(marginMm),
              },
            },
          },
          children: [
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              borders: NO_TABLE_BORDERS,
              rows: [new TableRow({ children: rowCells })],
            }),
          ],
        },
      ],
    });

    return await Packer.toBuffer(doc);
  }

  // =========================================================================
  // CASE 2: SINGLE-COLUMN (Banner Header / Centered / Clean ATS)
  // =========================================================================
  const docChildren: any[] = [];
  const isCentered = layout.headerStyle === 'centered';
  const isBanner = layout.headerStyle === 'banner';

  if (isBanner) {
    const bannerDark = isDarkHex(primaryHex);
    const nameCol = bannerDark ? 'FFFFFF' : '0F172A';
    const subCol = bannerDark ? 'DBEAFE' : primaryHex;
    const textCol = bannerDark ? 'F1F5F9' : '334155';

    const leftParas: Paragraph[] = [
      new Paragraph({
        spacing: { after: 25 },
        children: [
          new TextRun({ text: basics.fullName || '', bold: true, font: fontFamily, size: 42, color: nameCol }),
        ],
      }),
      ...(headlineText
        ? [
            new Paragraph({
              spacing: { after: 45 },
              children: [new TextRun({ text: headlineText, bold: true, font: fontFamily, size: baseHalfPt + 3, color: subCol })],
            }),
          ]
        : []),
      ...(contactItems.length > 0
        ? [
            new Paragraph({
              children: [new TextRun({ text: contactItems.join('   |   '), font: fontFamily, size: baseHalfPt - 2, color: textCol })],
            }),
          ]
        : []),
    ];

    const headerCells: TableCell[] = [
      new TableCell({
        width: { size: photoBuffer ? 78 : 100, type: WidthType.PERCENTAGE },
        verticalAlign: VerticalAlign.CENTER,
        shading: { type: ShadingType.SOLID, fill: primaryHex, color: primaryHex },
        margins: { top: 200, bottom: 200, left: 240, right: 200 },
        children: leftParas,
      }),
    ];

    if (photoBuffer) {
      headerCells.push(
        new TableCell({
          width: { size: 22, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.CENTER,
          shading: { type: ShadingType.SOLID, fill: primaryHex, color: primaryHex },
          margins: { top: 140, bottom: 140, left: 80, right: 200 },
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new ImageRun({
                  type: detectImageType(photoBuffer),
                  data: photoBuffer,
                  transformation: { width: 74, height: 84 },
                }),
              ],
            }),
          ],
        })
      );
    }

    docChildren.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_TABLE_BORDERS,
        rows: [new TableRow({ children: headerCells })],
      })
    );
  } else {
    // Centered or Clean Left ATS Header (with optional right photo)
    const headerAlign = isCentered ? AlignmentType.CENTER : AlignmentType.LEFT;
    const textParas: Paragraph[] = [
      new Paragraph({
        alignment: headerAlign,
        spacing: { after: 25 },
        children: [new TextRun({ text: basics.fullName || '', bold: true, font: fontFamily, size: 42, color: '0F172A' })],
      }),
      ...(headlineText
        ? [
            new Paragraph({
              alignment: headerAlign,
              spacing: { after: 40 },
              children: [new TextRun({ text: headlineText, bold: true, font: fontFamily, size: baseHalfPt + 3, color: primaryHex })],
            }),
          ]
        : []),
      ...(contactItems.length > 0
        ? [
            new Paragraph({
              alignment: headerAlign,
              spacing: { after: 90 },
              border: { bottom: { color: primaryHex, space: 4, style: BorderStyle.SINGLE, size: 8 } },
              children: [new TextRun({ text: contactItems.join('   |   '), font: fontFamily, size: baseHalfPt - 2, color: '475569' })],
            }),
          ]
        : []),
    ];

    if (photoBuffer && !isCentered) {
      docChildren.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 78, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.CENTER,
                  children: textParas,
                }),
                new TableCell({
                  width: { size: 22, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.CENTER,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      children: [
                        new ImageRun({
                          type: detectImageType(photoBuffer),
                          data: photoBuffer,
                          transformation: { width: 74, height: 84 },
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
    } else {
      docChildren.push(...textParas);
    }
  }

  if (basics.summary && basics.summary.trim()) {
    docChildren.push(
      buildSectionHeading('Profile Summary', primaryHex, fontFamily, baseHalfPt, layout.headingUppercase, false),
      new Paragraph({
        spacing: { before: 30, after: 75 },
        children: [new TextRun({ text: basics.summary.trim(), font: fontFamily, size: baseHalfPt - 1, color: '334155' })],
      })
    );
  }

  for (const sec of visibleSections) {
    docChildren.push(
      ...renderSectionParagraphs(sec, primaryHex, fontFamily, baseHalfPt, layout.bulletChar, false, showSkillLevels)
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(pageWidthMm),
              height: convertMillimetersToTwip(pageHeightMm),
            },
            margin: {
              top: convertMillimetersToTwip(marginMm),
              bottom: convertMillimetersToTwip(marginMm),
              left: convertMillimetersToTwip(marginMm),
              right: convertMillimetersToTwip(marginMm),
            },
          },
        },
        children: docChildren,
      },
    ],
  });

  return await Packer.toBuffer(doc);
}

