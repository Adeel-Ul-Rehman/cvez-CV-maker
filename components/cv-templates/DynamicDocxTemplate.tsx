import React from 'react';
import type { TemplateProps } from '@/lib/renderer/types';
import {
  getCandidateHeadline,
  getPhotoRadius,
  getVisibleSections,
  hexToRgba,
  renderStandardSectionItems,
} from '@/components/cv-templates/collections/shared';

function isDarkHexColor(hex?: string | null): boolean {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Relative perceptual luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52;
}

/**
 * Universal Dynamic Template Renderer for any Word-imported (.docx) CV template.
 * Faithfully preserves column count, exact column width ratios, sidebar side (left/right),
 * header alignment / banner shading, dark-sidebar contrast, fonts, colors, and photo placement,
 * with zero hardcoded candidate text.
 */
export const DynamicDocxTemplate: React.FC<TemplateProps> = ({ data, config }) => {
  const { basics, sections } = data;
  const primaryColor = config.primaryColor || '#1E40AF';
  const fontFamily = config.fontFamily || "'Inter', Arial, sans-serif";
  const sp = config.spacingScale || 1.0;
  const basePt = config.fontSizePt || 9.8;
  const lineHeight = config.lineHeight || 1.45;
  const hints = (config as any).layoutHints || {};
  const headingStyle = config.headingStyle || hints.headingStyle || 'uppercase';
  const showSkillLevels = (config as any).showSkillLevels !== false;

  const isTwoColumn = hints.columns !== 1;
  const headerStyle: 'left' | 'centered' | 'banner' = hints.headerStyle || 'left';
  const headerCentered = headerStyle === 'centered';
  const headerBanner = headerStyle === 'banner';
  const marginTopMm = typeof hints.marginTopMm === 'number' ? hints.marginTopMm : 10;
  const marginSideMm = typeof hints.marginSideMm === 'number' ? hints.marginSideMm : 13;

  const sidebarBg = hints.sidebarBg || hexToRgba(primaryColor, 0.045);
  const sidebarIsDark = isDarkHexColor(sidebarBg);

  // Determine exact column side & width percentage ratio
  const rawRatio = String(hints.columnRatio || '');
  const ratioParts = rawRatio.split('/').map((n) => parseInt(n.trim(), 10));
  const sidebarSide: 'left' | 'right' =
    hints.sidebarSide === 'left' || (ratioParts.length === 2 && ratioParts[0] < ratioParts[1])
      ? 'left'
      : 'right';

  let col0Pct = sidebarSide === 'left' ? 34 : 62;
  let col1Pct = 100 - col0Pct;
  if (
    ratioParts.length === 2 &&
    Number.isFinite(ratioParts[0]) &&
    Number.isFinite(ratioParts[1]) &&
    ratioParts[0] + ratioParts[1] > 0
  ) {
    const sum = ratioParts[0] + ratioParts[1];
    col0Pct = Math.min(78, Math.max(22, Math.round((ratioParts[0] / sum) * 100)));
    col1Pct = 100 - col0Pct;
  }

  const showPhoto = config.showPhoto !== false && Boolean(basics.photoUrl);
  const photoUrl = basics.photoUrl || '';
  const photoRadius = getPhotoRadius((config as any).photoShape, '6px');
  const photoPosition: 'left' | 'center' | 'right' =
    (config as any).photoPosition || (sidebarSide === 'left' && isTwoColumn ? 'left' : headerCentered ? 'center' : 'right');

  const candidateTitle = getCandidateHeadline(basics);
  const visibleSections = getVisibleSections(sections);

  const defaultSidebarTypes = ['skills', 'strengths', 'certifications', 'languages', 'interests'];
  const configuredSidebarList =
    isTwoColumn &&
    sidebarSide === 'left' &&
    Array.isArray(hints.leftSections) &&
    hints.leftSections.length > 0 &&
    !hints.leftSections.includes('all')
      ? hints.leftSections
      : isTwoColumn &&
          sidebarSide === 'right' &&
          Array.isArray(hints.rightSections) &&
          hints.rightSections.length > 0 &&
          !hints.rightSections.includes('all')
        ? hints.rightSections
        : defaultSidebarTypes;
  const sidebarTypes = new Set<string>(configuredSidebarList);
  const mainSections = isTwoColumn
    ? visibleSections.filter((s: any) => !sidebarTypes.has(s.type))
    : visibleSections;
  const sidebarSections = isTwoColumn
    ? visibleSections.filter((s: any) => sidebarTypes.has(s.type))
    : [];

  const contactItems = [
    basics.phone,
    basics.email,
    basics.location,
    basics.linkedin ? basics.linkedin.replace(/^https?:\/\/(www\.)?/, '') : null,
    basics.website ? basics.website.replace(/^https?:\/\/(www\.)?/, '') : null,
  ].filter(Boolean) as string[];

  const bannerBg = hints.bannerBg || (sidebarIsDark ? sidebarBg : primaryColor);
  const bannerIsDark = isDarkHexColor(bannerBg);

  const SectionHeader = ({ title, darkSurface = false }: { title: string; darkSurface?: boolean }) => {
    const headingColor = darkSurface ? '#ffffff' : primaryColor;
    const ruleColor = darkSurface ? 'rgba(255,255,255,0.45)' : primaryColor;
    const textTransform = headingStyle === 'capitalize' ? 'capitalize' : 'uppercase';

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginTop: `${8 * sp}px`,
          marginBottom: `${5 * sp}px`,
          ...(headingStyle === 'bordered'
            ? {
                borderBottom: `1.5px solid ${ruleColor}`,
                paddingBottom: '3px',
              }
            : {}),
        }}
      >
        <h2
          data-cv-heading="true"
          data-cv-dark={darkSurface ? 'true' : undefined}
          style={{
            margin: 0,
            fontSize: `${(basePt + 0.5).toFixed(1)}pt`,
            fontWeight: 700,
            letterSpacing: headingStyle === 'capitalize' ? '0.2px' : '0.7px',
            textTransform,
            color: headingColor,
            fontFamily,
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </h2>
        {headingStyle !== 'bordered' && (
          <div
            style={{
              flex: 1,
              height: '1.5px',
              backgroundColor: ruleColor,
              opacity: darkSurface ? 0.9 : 0.75,
            }}
          />
        )}
      </div>
    );
  };

  const photoElement = showPhoto && photoUrl && (
    <div
      data-cv-photo="true"
      style={{
        width: '26mm',
        height: '30mm',
        overflow: 'hidden',
        borderRadius: photoRadius,
        border: `2px solid ${headerBanner && bannerIsDark ? 'rgba(255,255,255,0.65)' : primaryColor}`,
        backgroundColor: '#f1f5f9',
        flexShrink: 0,
      }}
    >
      <img
        src={photoUrl}
        alt={basics.fullName || 'Profile'}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
      />
    </div>
  );

  const sidebarBlock = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: `${4 * sp}px`,
        backgroundColor: sidebarBg,
        color: sidebarIsDark ? '#f8fafc' : '#1e293b',
        padding: '8px 11px',
        borderRadius: '6px',
      }}
    >
      {sidebarSections.map((sec: any) => (
        <div key={sec.id}>
          <SectionHeader title={sec.title} darkSurface={sidebarIsDark} />
          <div style={{ color: sidebarIsDark ? 'rgba(248,250,252,0.92)' : undefined }}>
            {renderStandardSectionItems(sec, sidebarIsDark ? '#ffffff' : primaryColor, basePt, sp, {
              skillStyle: 'pills',
              showSkillLevels,
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const mainBlock = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${4 * sp}px` }}>
      {mainSections.map((sec: any) => (
        <div key={sec.id}>
          <SectionHeader title={sec.title} />
          {renderStandardSectionItems(sec, primaryColor, basePt, sp, {
            skillStyle: 'pills',
            showSkillLevels,
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div
      style={{
        width: '100%',
        maxWidth: config.pageSize === 'LETTER' ? '215.9mm' : '210mm',
        minHeight: config.pageSize === 'LETTER' ? '279.4mm' : '297mm',
        boxSizing: 'border-box',
        margin: '0 auto',
        padding: `${marginTopMm}mm ${marginSideMm}mm`,
        backgroundColor: '#ffffff',
        fontFamily,
        color: '#1e293b',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: 'flex',
          flexDirection: headerCentered || photoPosition === 'center' ? 'column' : photoPosition === 'left' ? 'row-reverse' : 'row',
          justifyContent: headerCentered ? 'center' : 'space-between',
          alignItems: 'center',
          textAlign: headerCentered ? 'center' : 'left',
          gap: '14px',
          marginBottom: `${7 * sp}px`,
          ...(headerBanner
            ? {
                backgroundColor: bannerBg,
                color: bannerIsDark ? '#ffffff' : '#0f172a',
                padding: '12px 14px',
                borderRadius: '6px',
              }
            : {
                borderBottom: `2px solid ${primaryColor}`,
                paddingBottom: '8px',
              }),
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1
            style={{
              margin: '0 0 2px 0',
              fontSize: '21pt',
              fontWeight: 800,
              lineHeight: 1.1,
              fontFamily,
              color: headerBanner && bannerIsDark ? '#ffffff' : '#0f172a',
              letterSpacing: '-0.3px',
            }}
          >
            {basics.fullName || ''}
          </h1>

          {candidateTitle && (
            <div
              style={{
                fontSize: `${(basePt + 1).toFixed(1)}pt`,
                fontWeight: 600,
                color: headerBanner && bannerIsDark ? 'rgba(255,255,255,0.9)' : primaryColor,
                marginBottom: '4px',
                fontFamily,
              }}
            >
              {candidateTitle}
            </div>
          )}

          {contactItems.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: headerCentered ? 'center' : 'flex-start',
                gap: '4px 12px',
                fontSize: `${(basePt - 1).toFixed(1)}pt`,
                color: headerBanner && bannerIsDark ? 'rgba(255,255,255,0.82)' : '#475569',
                lineHeight: 1.35,
              }}
            >
              {contactItems.map((item, idx) => (
                <span key={idx}>
                  {item}
                  {idx < contactItems.length - 1 ? '  ·' : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        {photoElement}
      </div>

      {/* SUMMARY */}
      {basics.summary && (
        <div style={{ marginBottom: `${5 * sp}px` }}>
          <SectionHeader title="Profile Summary" />
          <p
            style={{
              margin: 0,
              fontSize: `${(basePt - 0.3).toFixed(1)}pt`,
              lineHeight,
              color: '#334155',
              textAlign: headerCentered ? 'center' : 'left',
            }}
          >
            {basics.summary}
          </p>
        </div>
      )}

      {/* BODY: 2-Column (respecting exact sidebarSide & columnRatio) or 1-Column */}
      {isTwoColumn && sidebarSections.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `${col0Pct}% ${col1Pct}%`,
            gap: '14px',
            flex: 1,
          }}
        >
          {sidebarSide === 'left' ? (
            <>
              {sidebarBlock}
              {mainBlock}
            </>
          ) : (
            <>
              {mainBlock}
              {sidebarBlock}
            </>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${4 * sp}px`, flex: 1 }}>
          {visibleSections.map((sec: any) => (
            <div key={sec.id}>
              <SectionHeader title={sec.title} />
              {renderStandardSectionItems(sec, primaryColor, basePt, sp, {
                skillStyle: 'inline',
                showSkillLevels,
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
