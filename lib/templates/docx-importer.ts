import zlib from 'zlib';
import path from 'path';
import { validateDocxZipMagicBytes, isSafeRasterDataUrl } from '@/lib/security';

const MAX_ZIP_ENTRIES = 250;
const MAX_XML_BYTES = 5 * 1024 * 1024; // 5 MB uncompressed XML limit (ZIP bomb defense)
const MAX_MEDIA_BYTES = 2 * 1024 * 1024; // 2 MB per image limit

interface ZipEntryMap {
  [entryName: string]: Buffer;
}

/**
 * Pure Node.js ZIP reader using Central Directory headers + zlib.inflateRawSync.
 * Enforces strict entry count, decompression size, and path traversal limits.
 */
function readDocxZipEntries(zipBuf: Buffer): ZipEntryMap {
  if (!validateDocxZipMagicBytes(zipBuf)) {
    throw new Error('Invalid .docx archive (missing PKZIP header)');
  }

  // Locate End of Central Directory (0x06054b50) scanning from end (max comment 64KB)
  const minOffset = Math.max(0, zipBuf.length - 65557);
  let eocdOffset = -1;
  for (let i = zipBuf.length - 22; i >= minOffset; i--) {
    if (zipBuf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Corrupt .docx archive (EOCD record not found)');
  }

  const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);

  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error('Archive exceeds maximum allowed entry count');
  }

  const entries: ZipEntryMap = {};
  let cursor = cdOffset;

  for (let idx = 0; idx < totalEntries; idx++) {
    if (cursor + 46 > zipBuf.length || zipBuf.readUInt32LE(cursor) !== 0x02014b50) {
      break;
    }

    const compressionMethod = zipBuf.readUInt16LE(cursor + 10);
    const compressedSize = zipBuf.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuf.readUInt32LE(cursor + 24);
    const nameLen = zipBuf.readUInt16LE(cursor + 28);
    const extraLen = zipBuf.readUInt16LE(cursor + 30);
    const commentLen = zipBuf.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuf.readUInt32LE(cursor + 42);

    const rawName = zipBuf.toString('utf8', cursor + 46, cursor + 46 + nameLen);
    cursor += 46 + nameLen + extraLen + commentLen;

    // Normalize and reject directory traversal
    const normalizedName = rawName.replace(/\\/g, '/');
    if (normalizedName.includes('..') || normalizedName.startsWith('/')) {
      throw new Error(`Unsafe ZIP entry path rejected: ${normalizedName}`);
    }

    const isXml = normalizedName.endsWith('.xml') || normalizedName.endsWith('.rels');
    const isMedia = normalizedName.startsWith('word/media/');
    if (!isXml && !isMedia) continue;

    const maxAllowed = isMedia ? MAX_MEDIA_BYTES : MAX_XML_BYTES;
    if (uncompressedSize > maxAllowed) continue;

    if (localHeaderOffset + 30 > zipBuf.length || zipBuf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      continue;
    }

    const localNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > zipBuf.length) continue;

    const slice = zipBuf.subarray(dataStart, dataEnd);
    let output: Buffer;

    if (compressionMethod === 0) {
      output = Buffer.from(slice);
    } else if (compressionMethod === 8) {
      output = zlib.inflateRawSync(slice, { maxOutputLength: maxAllowed });
    } else {
      continue;
    }

    entries[normalizedName] = output;
  }

  return entries;
}

function cleanHex(raw?: string | null): string | null {
  if (!raw) return null;
  let c = raw.replace('#', '').trim().toUpperCase();
  if (c.length === 3) {
    c = c
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  if (c.length === 6 && /^[0-9A-F]{6}$/.test(c)) {
    return `#${c}`;
  }
  return null;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function pickImageMime(filename: string, buf: Buffer): string | null {
  const lower = filename.toLowerCase();
  if (
    lower.endsWith('.png') &&
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) &&
    buf.length >= 3 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8 &&
    buf[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  return null;
}

export interface DocxExtractOutput {
  template: {
    key: string;
    name: string;
    description: string;
    category: string;
    sourceFile: string;
    supportedSections: string[];
    defaultConfig: {
      fontFamily: string;
      fontSizePt: number;
      primaryColor: string;
      spacingScale: number;
      showPhoto: boolean;
      photoPosition?: 'left' | 'center' | 'right';
      headingStyle?: 'uppercase' | 'capitalize' | 'underlined' | 'bordered';
      pageSize: 'A4' | 'LETTER';
    };
    layoutHints: {
      columns: number;
      columnRatio: string;
      headerStyle: 'left' | 'centered' | 'banner';
      hasPhoto: boolean;
      hasSidebar?: boolean;
      sidebarSide?: 'left' | 'right';
      sidebarBg?: string;
      bannerBg?: string;
      marginTopMm?: number;
      marginSideMm?: number;
      headingStyle?: 'uppercase' | 'capitalize' | 'underlined' | 'bordered';
      leftSections: string[];
      rightSections: string[];
    };
  };
  sampleData: any;
  photoDataUrl: string | null;
  photoBuffer: Buffer | null;
  photoExt: 'png' | 'jpg' | null;
}

/**
 * Pure Node.js extractor that analyzes any Word (.docx) buffer to produce
 * an editable template definition, safe photo data, and realistic sample content.
 */
export function extractDocxTemplateFromBuffer(
  docxBuffer: Buffer,
  options: {
    templateKey: string;
    templateName: string;
    category: string;
    originalFileName?: string;
    isAts?: boolean;
  }
): DocxExtractOutput {
  const { templateKey, templateName, category, originalFileName = 'template.docx', isAts } = options;
  const entries = readDocxZipEntries(docxBuffer);

  const documentXml = entries['word/document.xml']?.toString('utf8') || '';
  if (!documentXml) {
    throw new Error('The uploaded .docx file does not contain readable word/document.xml');
  }
  const stylesXml = entries['word/styles.xml']?.toString('utf8') || '';
  const combinedXml = `${documentXml}\n${stylesXml}`;

  // 1. Extract dominant font family (skipping generic fallback Calibri when custom font exists)
  const SKIP_FONTS = new Set([
    'Calibri',
    'Calibri Light',
    'Symbol',
    'Wingdings',
    'Webdings',
    'Segoe UI Emoji',
    'Segoe UI Symbol',
    'Apple Color Emoji',
    'Noto Color Emoji',
  ]);
  const fontCounts = new Map<string, number>();
  const fontRegex = /w:ascii="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = fontRegex.exec(combinedXml)) !== null) {
    const f = m[1].trim();
    if (!f || f.startsWith('+') || SKIP_FONTS.has(f)) continue;
    fontCounts.set(f, (fontCounts.get(f) || 0) + 1);
  }
  let primaryFont = 'Inter';
  if (fontCounts.size > 0) {
    primaryFont = Array.from(fontCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
  } else if (/times/i.test(combinedXml)) {
    primaryFont = 'Times New Roman';
  } else if (/georgia/i.test(combinedXml)) {
    primaryFont = 'Georgia';
  } else if (/arial/i.test(combinedXml)) {
    primaryFont = 'Arial';
  }

  // 2. Extract dominant accent hex color from document.xml first (fall back to styles.xml / shading)
  const NEUTRAL_HEXES = new Set([
    '#000000',
    '#0D0D0D',
    '#111111',
    '#222222',
    '#333333',
    '#444444',
    '#555555',
    '#666666',
    '#777777',
    '#0F172A',
    '#1E293B',
    '#334155',
    '#475569',
    '#64748B',
    '#111827',
    '#1F2937',
    '#374151',
    '#4B5563',
    '#6B7280',
    '#FFFFFF',
    '#F8FAFC',
    '#F2F2F2',
  ]);
  const isVeryLightInk = (hex: string): boolean => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.8;
  };
  const collectColors = (xmlSource: string) => {
    const counts = new Map<string, number>();
    const valColorRegex = /<w:color\b[^>]*w:val="([0-9A-Fa-f]{6})"/g;
    let match: RegExpExecArray | null;
    while ((match = valColorRegex.exec(xmlSource)) !== null) {
      const hex = cleanHex(match[1]);
      if (hex && !NEUTRAL_HEXES.has(hex) && !isVeryLightInk(hex)) {
        counts.set(hex, (counts.get(hex) || 0) + 1);
      }
    }
    return counts;
  };

  let colorCounts = collectColors(documentXml);
  if (colorCounts.size === 0) {
    colorCounts = collectColors(stylesXml);
  }
  let primaryColor = '#1E40AF';
  let hasExplicitAccentRun = false;
  if (colorCounts.size > 0) {
    primaryColor = Array.from(colorCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
    hasExplicitAccentRun = true;
  }

  // 2b. Extract body font size (most common <w:sz> in readable 8pt–13pt range)
  let fontSizePt = 10;
  const szCounts = new Map<number, number>();
  const szRegex = /<w:sz\b[^>]*w:val="(\d+)"/g;
  let szMatch: RegExpExecArray | null;
  while ((szMatch = szRegex.exec(documentXml)) !== null) {
    const halfPt = parseInt(szMatch[1], 10);
    if (halfPt >= 16 && halfPt <= 26) {
      szCounts.set(halfPt, (szCounts.get(halfPt) || 0) + 1);
    }
  }
  if (szCounts.size > 0) {
    const dominantHalfPt = Array.from(szCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
    fontSizePt = Math.round((dominantHalfPt / 2) * 2) / 2;
  }

  // 2c. Extract heading style from Word paragraph borders / caps
  let headingStyle: 'uppercase' | 'capitalize' | 'underlined' | 'bordered' = 'uppercase';
  if (/<w:pBdr>[\s\S]{0,300}<w:left\b/.test(combinedXml)) {
    headingStyle = 'bordered';
  } else if (/<w:pBdr>[\s\S]{0,300}<w:bottom\b/.test(combinedXml)) {
    headingStyle = 'underlined';
  } else if (/<w:caps\b/.test(combinedXml)) {
    headingStyle = 'uppercase';
  }

  // 3. Detect page size & margins (<w:pgSz>, <w:pgMar>)
  let pageSize: 'A4' | 'LETTER' = 'A4';
  const pgSzMatch = documentXml.match(/<w:pgSz\b[^>]*w:w="(\d+)"[^>]*w:h="(\d+)"/);
  if (pgSzMatch) {
    const pgW = parseInt(pgSzMatch[1], 10);
    // Letter is ~12240 twips wide, A4 is ~11906 twips wide
    if (pgW >= 12150) {
      pageSize = 'LETTER';
    }
  }

  let marginTopMm = 10;
  let marginSideMm = 13;
  const pgMarMatch = documentXml.match(/<w:pgMar\b([^>]*)/);
  if (pgMarMatch) {
    const attrs = pgMarMatch[1];
    const topMatch = attrs.match(/w:top="(\d+)"/);
    const leftMatch = attrs.match(/w:left="(\d+)"/);
    if (topMatch) {
      const mm = Math.round(parseInt(topMatch[1], 10) / 56.6929);
      marginTopMm = Math.min(24, Math.max(6, mm || 10));
    }
    if (leftMatch) {
      const mm = Math.round(parseInt(leftMatch[1], 10) / 56.6929);
      marginSideMm = Math.min(24, Math.max(6, mm || 13));
    }
  }

  // Helper to strip tags and inspect a <w:tc> table cell accurately
  const inspectTableCell = (tcXml: string) => {
    const tcPrMatch = tcXml.match(/<w:tcPr>([\s\S]*?)<\/w:tcPr>/);
    const tcPr = tcPrMatch ? tcPrMatch[1] : '';
    const shdM = tcPr.match(/<w:shd\b[^>]*w:fill="([0-9A-Fa-f]{6})"/);
    const shdHex = shdM ? cleanHex(shdM[1]) : null;
    const fillHex = shdHex && shdHex !== '#FFFFFF' && shdHex !== '#000000' ? shdHex : undefined;
    const tcWMatch = tcPr.match(/<w:tcW\b[^>]*w:w="(\d+)"/);
    const widthVal = tcWMatch ? parseInt(tcWMatch[1], 10) : 0;
    const headingLines: string[] = [];
    const pMatches = Array.from(tcXml.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g));
    for (const pm of pMatches) {
      const pRuns = Array.from(pm[1].matchAll(/<w:t(?:\s+[^>]*)?>([^<]+)<\/w:t>/g)).map((r) =>
        decodeXmlEntities(r[1])
      );
      const line = pRuns.join('').trim();
      if (line.length >= 2 && line.length <= 42) {
        headingLines.push(line);
      }
    }
    const textParts: string[] = [];
    const cellTextRegex = /<w:t(?:\s+[^>]*)?>([^<]+)<\/w:t>/g;
    let tm: RegExpExecArray | null;
    while ((tm = cellTextRegex.exec(tcXml)) !== null) {
      textParts.push(decodeXmlEntities(tm[1]));
    }
    return {
      fillHex,
      widthVal,
      headingText: headingLines.join('\n'),
      text: textParts.join(' ').trim(),
    };
  };

  const detectSectionKeysInText = (txt: string): string[] => {
    const lower = txt.toLowerCase();
    const detected: string[] = [];
    const rules: Array<[string, RegExp]> = [
      ['summary', /\b(summary|profile|objective|about me)\b/],
      ['experience', /\b(experience|employment|work history|career)\b/],
      ['education', /\b(education|academic|qualifications|degrees)\b/],
      ['skills', /\b(skills|competencies|expertise|proficiencies|technologies)\b/],
      ['projects', /\b(projects|portfolio|key initiatives)\b/],
      ['certifications', /\b(certifications|certificates|licenses|credentials)\b/],
      ['languages', /\b(languages|linguistic)\b/],
      ['strengths', /\b(strengths|highlights|achievements)\b/],
      ['interests', /\b(interests|hobbies)\b/],
      ['awards', /\b(awards|honors|recognitions)\b/],
      ['references', /\b(references|referees)\b/],
    ];
    for (const [key, rx] of rules) {
      if (rx.test(lower)) detected.push(key);
    }
    return detected;
  };

  // 4. Inspect rows (<w:tr>) to separate header banners from 2-column content layout
  let sidebarBg: string | undefined;
  let bannerBg: string | undefined;
  let twoColCells: [ReturnType<typeof inspectTableCell>, ReturnType<typeof inspectTableCell>] | null = null;
  const rowMatches = Array.from(documentXml.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g));
  for (let rIdx = 0; rIdx < rowMatches.length; rIdx++) {
    const rowXml = rowMatches[rIdx][1];
    const cellMatches = Array.from(rowXml.matchAll(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g));
    if (cellMatches.length === 1 && rIdx <= 1 && !bannerBg) {
      const c0 = inspectTableCell(cellMatches[0][0]);
      if (c0.fillHex) bannerBg = c0.fillHex;
    } else if (cellMatches.length === 2) {
      const c0 = inspectTableCell(cellMatches[0][0]);
      const c1 = inspectTableCell(cellMatches[1][0]);
      // Prefer main body 2-column row over compact top contact rows
      const totalChars = c0.text.length + c1.text.length;
      if (!twoColCells || totalChars > twoColCells[0].text.length + twoColCells[1].text.length) {
        twoColCells = [c0, c1];
      }
    }
  }

  const tblGridMatches = Array.from(documentXml.matchAll(/<w:tblGrid>([\s\S]*?)<\/w:tblGrid>/g));
  let chosenWidths: number[] | null = null;
  for (const gm of tblGridMatches) {
    const colWidths = Array.from(gm[1].matchAll(/<w:gridCol\b[^>]*w:w="(\d+)"/g))
      .map((cw) => parseInt(cw[1], 10))
      .filter((w) => w > 0);
    if (colWidths.length === 2) {
      chosenWidths = colWidths;
      break;
    }
  }
  if (!chosenWidths && twoColCells && twoColCells[0].widthVal > 0 && twoColCells[1].widthVal > 0) {
    chosenWidths = [twoColCells[0].widthVal, twoColCells[1].widthVal];
  }

  const hasTwoGridCols =
    Boolean(twoColCells) ||
    Boolean(chosenWidths) ||
    (documentXml.match(/<w:gridCol\b/g) || []).length >= 2;
  const hasMultiCols = /<w:cols\b[^>]*w:num="(?:2|3)"/.test(documentXml);
  const hasTwoTablesSideBySide =
    documentXml.includes('wp:anchor') &&
    /horizOffset|positionH/.test(documentXml);
  const numColumns = isAts ? 1 : hasTwoGridCols || hasMultiCols || hasTwoTablesSideBySide ? 2 : 1;

  let leftPct = 62;
  let rightPct = 38;
  let sidebarSide: 'left' | 'right' = 'right';

  if (numColumns === 2 && chosenWidths && chosenWidths.length === 2) {
    const totalW = chosenWidths[0] + chosenWidths[1];
    if (totalW > 0) {
      const p0 = Math.min(78, Math.max(22, Math.round((chosenWidths[0] / totalW) * 100)));
      const p1 = 100 - p0;
      leftPct = p0;
      rightPct = p1;
      if (p0 < p1) {
        sidebarSide = 'left';
      } else {
        sidebarSide = 'right';
      }
    }
  }

  if (numColumns === 2 && twoColCells) {
    const [c0, c1] = twoColCells;
    if (c0.fillHex && !c1.fillHex) {
      sidebarSide = 'left';
      sidebarBg = c0.fillHex;
      if (!chosenWidths) {
        leftPct = 34;
        rightPct = 66;
      }
    } else if (c1.fillHex && !c0.fillHex) {
      sidebarSide = 'right';
      sidebarBg = c1.fillHex;
      if (!chosenWidths) {
        leftPct = 66;
        rightPct = 34;
      }
    } else if (c0.fillHex && c1.fillHex) {
      sidebarBg = sidebarSide === 'left' ? c0.fillHex : c1.fillHex;
    }
  }

  // Fallback shading check only if 2-col table didn't distinguish banner vs sidebar
  if (!sidebarBg && !bannerBg) {
    const shdMatch = documentXml.match(/<w:shd\b[^>]*w:fill="([0-9A-Fa-f]{6})"/);
    if (shdMatch) {
      const bgHex = cleanHex(shdMatch[1]);
      if (bgHex && bgHex !== '#FFFFFF' && bgHex !== '#000000') {
        if (numColumns === 2) sidebarBg = bgHex;
        else bannerBg = bgHex;
      }
    }
  }

  // Use brand sidebar/banner shade if primaryColor had no non-neutral text runs
  if (!hasExplicitAccentRun) {
    if (bannerBg && !NEUTRAL_HEXES.has(bannerBg)) primaryColor = bannerBg;
    else if (sidebarBg && !NEUTRAL_HEXES.has(sidebarBg)) primaryColor = sidebarBg;
  }

  const columnRatio = numColumns === 2 ? `${leftPct}/${rightPct}` : '100';

  // Detect header alignment & optional banner shading
  const topSlice = documentXml.slice(0, 5000);
  const headerCentered = /<w:jc\b[^>]*w:val="center"/.test(topSlice);
  const headerRight = /<w:jc\b[^>]*w:val="right"/.test(topSlice);
  const hasTopBannerShading =
    Boolean(bannerBg) ||
    (numColumns === 1 &&
      /<w:tc>[\s\S]*?<w:gridSpan\b|<w:tbl>[\s\S]{0,1200}<w:shd\b[^>]*w:fill="(?!FFFFFF)[0-9A-Fa-f]{6}"/i.test(
        topSlice
      ));
  const headerStyle: 'left' | 'centered' | 'banner' = hasTopBannerShading
    ? 'banner'
    : headerCentered
      ? 'centered'
      : 'left';

  const photoPosition: 'left' | 'center' | 'right' =
    sidebarSide === 'left' && numColumns === 2
      ? 'left'
      : headerCentered
        ? 'center'
        : headerRight
          ? 'right'
          : 'right';

  // Derive actual leftSections / rightSections from the uploaded Word columns
  const defaultSidebarSectionList = ['skills', 'strengths', 'certifications', 'languages', 'interests'];
  const defaultMainSectionList = ['summary', 'experience', 'education', 'projects', 'awards', 'references'];
  let detectedLeftSections: string[] =
    numColumns === 2
      ? sidebarSide === 'left'
        ? [...defaultSidebarSectionList]
        : [...defaultMainSectionList]
      : ['all'];
  let detectedRightSections: string[] =
    numColumns === 2
      ? sidebarSide === 'left'
        ? [...defaultMainSectionList]
        : [...defaultSidebarSectionList]
      : [];

  if (numColumns === 2 && twoColCells) {
    const c0Keys = detectSectionKeysInText(
      twoColCells[0].headingText || twoColCells[0].text
    ).filter((k) => k !== 'summary');
    const c1Keys = detectSectionKeysInText(
      twoColCells[1].headingText || twoColCells[1].text
    ).filter((k) => k !== 'summary');
    if (c0Keys.length > 0 && c1Keys.length > 0) {
      const c0RawSet = new Set(c0Keys);
      const c1RawSet = new Set(c1Keys);
      const uniqueC0: string[] = [];
      const uniqueC1: string[] = [];
      const allKnown = [
        'experience',
        'education',
        'skills',
        'projects',
        'strengths',
        'certifications',
        'languages',
        'interests',
        'awards',
        'references',
        'custom',
      ];
      for (const k of allKnown) {
        const in0 = c0RawSet.has(k);
        const in1 = c1RawSet.has(k);
        const belongsInSidebar = defaultSidebarSectionList.includes(k);
        const preferC0 =
          (sidebarSide === 'left' && belongsInSidebar) ||
          (sidebarSide === 'right' && !belongsInSidebar);
        if (in0 && !in1) {
          uniqueC0.push(k);
        } else if (in1 && !in0) {
          uniqueC1.push(k);
        } else if (preferC0) {
          uniqueC0.push(k);
        } else {
          uniqueC1.push(k);
        }
      }
      detectedLeftSections = uniqueC0;
      detectedRightSections = uniqueC1;
    }
  }

  // 4. Inspect embedded media for profile photo
  let photoBuffer: Buffer | null = null;
  let photoExt: 'png' | 'jpg' | null = null;
  let photoDataUrl: string | null = null;

  for (const [name, buf] of Object.entries(entries)) {
    if (!name.startsWith('word/media/')) continue;
    const mime = pickImageMime(name, buf);
    if (!mime) continue;
    // Pick reasonably sized raster image (> 2 KB and < 1.5 MB)
    if (buf.length >= 2048 && buf.length <= 1500 * 1024) {
      photoBuffer = buf;
      photoExt = mime === 'image/png' ? 'png' : 'jpg';
      if (buf.length <= 180 * 1024) {
        const candidateUri = `data:${mime};base64,${buf.toString('base64')}`;
        if (isSafeRasterDataUrl(candidateUri)) {
          photoDataUrl = candidateUri;
        }
      }
      break;
    }
  }

  const hasPhoto = Boolean(photoBuffer);

  // Extract first few clean text paragraphs solely for role/domain inference (never leak raw PII if avoidable)
  const textTokens: string[] = [];
  const tRegex = /<w:t(?:\s+[^>]*)?>([^<]+)<\/w:t>/g;
  while ((m = tRegex.exec(documentXml)) !== null && textTokens.length < 40) {
    const clean = decodeXmlEntities(m[1]).trim();
    if (clean) textTokens.push(clean);
  }
  const samplePreviewText = textTokens.join(' ').toLowerCase();

  const isTech = /(engineer|developer|software|python|react|cloud)/.test(samplePreviewText);
  const isBiz = /(finance|marketing|manager|sales|director|analyst)/.test(samplePreviewText);
  const inferredRole = isTech
    ? 'Senior Software Engineer'
    : isBiz
    ? 'Senior Operations Manager'
    : 'Project Specialist';

  const safeBaseFile = path.basename(originalFileName).replace(/[^a-zA-Z0-9._-]/g, '_');

  const templateDef: DocxExtractOutput['template'] = {
    key: templateKey,
    name: templateName,
    description: `Imported Word layout (${numColumns}-column, ${primaryFont} typography, ${primaryColor} accent)${hasPhoto ? ' with profile photo' : ' (no-photo ATS clean)'}.`,
    category,
    sourceFile: safeBaseFile,
    supportedSections: [
      'summary',
      'experience',
      'education',
      'skills',
      'projects',
      'strengths',
      'interests',
      'certifications',
      'languages',
      'references',
      'awards',
      'custom',
    ],
    defaultConfig: {
      fontFamily: primaryFont,
      fontSizePt,
      primaryColor,
      spacingScale: 1.0,
      showPhoto: hasPhoto,
      photoPosition,
      headingStyle,
      pageSize,
    },
    layoutHints: {
      columns: numColumns,
      columnRatio,
      headerStyle,
      hasPhoto,
      hasSidebar: numColumns === 2,
      ...(numColumns === 2 ? { sidebarSide } : {}),
      ...(sidebarBg ? { sidebarBg } : {}),
      ...(bannerBg ? { bannerBg } : {}),
      marginTopMm,
      marginSideMm,
      headingStyle,
      leftSections: detectedLeftSections,
      rightSections: detectedRightSections,
    },
  };

  const sampleData = {
    basics: {
      fullName: 'Jordan Ellis',
      headline: inferredRole,
      email: 'jordan.ellis@example.com',
      phone: '+1 (555) 234-5678',
      location: 'Toronto, Canada',
      website: 'https://jordanellis.example.com',
      linkedin: 'https://linkedin.com/in/jordanellis',
      summary:
        'Results-driven professional with a strong record of leading cross-functional initiatives, optimizing operational workflows, and delivering measurable outcomes.',
      photoUrl: hasPhoto ? '/samples/creative-profile-photo.jpg' : '',
    },
    sections: [
      {
        id: 'sec-exp',
        type: 'experience',
        title: 'Work Experience',
        visible: true,
        items: [
          {
            company: 'Northstar Solutions Ltd.',
            role: inferredRole,
            location: 'Toronto, Canada',
            startDate: '2022-03',
            current: true,
            description:
              '• Led cross-functional delivery across key client engagements, reducing turnaround time by 28%.\n• Standardized reporting workflows and mentored 4 junior team members.',
          },
          {
            company: 'Horizon Systems Group',
            role: 'Associate Specialist',
            location: 'Ottawa, Canada',
            startDate: '2019-06',
            endDate: '2022-02',
            current: false,
            description:
              '• Coordinated quarterly project schedules and improved stakeholder satisfaction ratings above 94%.',
          },
        ],
      },
      {
        id: 'sec-edu',
        type: 'education',
        title: 'Education',
        visible: true,
        items: [
          {
            institution: 'University of Waterloo',
            degree: 'Bachelor of Science',
            field: 'Applied Sciences',
            location: 'Waterloo, ON',
            startDate: '2015',
            endDate: '2019',
            description: "Graduated with Honours • Dean's List",
          },
        ],
      },
      {
        id: 'sec-skills',
        type: 'skills',
        title: 'Skills & Core Competencies',
        visible: true,
        items: [
          { name: 'Strategic Planning' },
          { name: 'Cross-Functional Leadership' },
          { name: 'Process Optimization' },
          { name: 'Data Analysis' },
          { name: 'Client Communication' },
          { name: 'Project Delivery' },
        ],
      },
      {
        id: 'sec-certs',
        type: 'certifications',
        title: 'Certifications',
        visible: true,
        items: [
          {
            name: 'Project Management Professional (PMP)',
            issuer: 'PMI',
            date: '2023',
          },
        ],
      },
      {
        id: 'sec-lang',
        type: 'languages',
        title: 'Languages',
        visible: true,
        items: [
          { name: 'English', proficiency: 'native' },
          { name: 'French', proficiency: 'conversational' },
        ],
      },
    ],
  };

  return {
    template: templateDef,
    sampleData,
    photoDataUrl,
    photoBuffer,
    photoExt,
  };
}

/**
 * Extracts readable structured plain text from any Microsoft Word (.docx) buffer
 * purely in Node.js without external binaries or disk temp files.
 */
export function extractDocxPlainText(docxBuffer: Buffer): string {
  const entries = readDocxZipEntries(docxBuffer);
  const xmlParts = [
    entries['word/header1.xml']?.toString('utf8') || '',
    entries['word/document.xml']?.toString('utf8') || '',
    entries['word/footer1.xml']?.toString('utf8') || '',
  ].filter(Boolean);

  if (xmlParts.length === 0 || !entries['word/document.xml']) {
    throw new Error('The uploaded .docx file does not contain readable word/document.xml');
  }

  const lines: string[] = [];
  for (const xml of xmlParts) {
    const formatted = xml
      .replace(/<\/w:tc>/g, ' | ')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<w:br\b[^>]*\/>/g, '\n')
      .replace(/<w:tab\b[^>]*\/>/g, '  ')
      .replace(/<[^>]+>/g, '');

    for (const rawLine of formatted.split('\n')) {
      const clean = decodeXmlEntities(rawLine)
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\s+\|\s+/g, ' | ')
        .replace(/^(\s*\|\s*)+|(\s*\|\s*)+$/g, '')
        .trim();
      if (clean) lines.push(clean);
    }
  }

  return lines.join('\n').slice(0, 24000);
}
