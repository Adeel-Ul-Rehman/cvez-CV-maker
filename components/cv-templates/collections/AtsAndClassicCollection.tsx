import React from 'react';
import type { TemplateProps } from '@/lib/renderer/types';
import { formatDateRange } from '@/lib/renderer/styles';
import {
  getCandidateHeadline,
  getVisibleSections,
  hexToRgba,
  renderStandardSectionItems,
  splitLines,
} from './shared';

interface Props extends TemplateProps {
  templateKey: string;
}

export const AtsAndClassicCollection: React.FC<Props> = ({ templateKey, data, config }) => {
  const { basics, sections } = data;
  const primaryColor = config.primaryColor || '#111827';
  const sp = config.spacingScale || 1.0;
  const basePt = config.fontSizePt || 10;
  const headline = getCandidateHeadline(basics);
  const visibleSections = getVisibleSections(sections);

  const contactItems = [
    basics.location,
    basics.phone,
    basics.email,
    basics.linkedin ? basics.linkedin.replace(/^https?:\/\/(www\.)?/, '') : null,
    basics.website ? basics.website.replace(/^https?:\/\/(www\.)?/, '') : null,
  ].filter(Boolean) as string[];

  // Order sections specifically for education-first or skills-first variants
  const orderedSections = (() => {
    if (templateKey === 'fresh-graduate-starter') {
      const priority: Record<string, number> = {
        education: 1,
        projects: 2,
        skills: 3,
        experience: 4,
        certifications: 5,
      };
      return [...visibleSections].sort((a, b) => (priority[a.type] || 10) - (priority[b.type] || 10));
    }
    if (templateKey === 'silicon-valley-tech') {
      const priority: Record<string, number> = {
        skills: 1,
        experience: 2,
        projects: 3,
        education: 4,
      };
      return [...visibleSections].sort((a, b) => (priority[a.type] || 10) - (priority[b.type] || 10));
    }
    if (templateKey === 'corporate-boardroom') {
      const priority: Record<string, number> = {
        strengths: 1,
        experience: 2,
        skills: 3,
        education: 4,
      };
      return [...visibleSections].sort((a, b) => (priority[a.type] || 10) - (priority[b.type] || 10));
    }
    return visibleSections;
  })();

  const isCenteredHeader =
    templateKey === 'harvard-ivy-ats' ||
    templateKey === 'wallstreet-finance' ||
    templateKey === 'oxford-academic-cv';

  const isCompact = templateKey === 'compact-single-page' || templateKey === 'wallstreet-finance';
  const pagePadding = isCompact ? '10mm 13mm' : templateKey === 'nordic-minimal-clean' ? '14mm 18mm' : '12mm 16mm';

  // Section Heading renderer tailored to each template identity
  const renderSectionHeading = (title: string) => {
    if (templateKey === 'silicon-valley-tech') {
      return (
        <div
          data-cv-heading="true"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: `${6 * sp}px`,
            marginTop: `${10 * sp}px`,
          }}
        >
          <span
            style={{
              width: '4px',
              height: '13px',
              backgroundColor: primaryColor,
              borderRadius: '2px',
              display: 'inline-block',
            }}
          />
          <span
            style={{
              fontSize: `${basePt + 0.5}pt`,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              color: '#0f172a',
            }}
          >
            {title}
          </span>
          <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
        </div>
      );
    }

    if (templateKey === 'simple-everyday' || templateKey === 'fresh-graduate-starter') {
      return (
        <div
          data-cv-heading="true"
          style={{
            fontSize: `${basePt + 0.5}pt`,
            fontWeight: 700,
            color: primaryColor,
            backgroundColor: hexToRgba(primaryColor, 0.08),
            padding: '4px 10px',
            borderRadius: '6px',
            borderLeft: `3.5px solid ${primaryColor}`,
            marginBottom: `${7 * sp}px`,
            marginTop: `${10 * sp}px`,
          }}
        >
          {title}
        </div>
      );
    }

    if (templateKey === 'nordic-minimal-clean') {
      return (
        <div
          data-cv-heading="true"
          style={{
            fontSize: `${basePt - 0.5}pt`,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '2.2px',
            color: primaryColor,
            marginBottom: `${7 * sp}px`,
            marginTop: `${12 * sp}px`,
          }}
        >
          {title}
        </div>
      );
    }

    if (templateKey === 'corporate-boardroom') {
      return (
        <div
          data-cv-heading="true"
          style={{
            fontSize: `${basePt + 0.5}pt`,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '1.1px',
            color: primaryColor,
            borderBottom: `2px solid ${primaryColor}`,
            paddingBottom: '3px',
            marginBottom: `${7 * sp}px`,
            marginTop: `${11 * sp}px`,
          }}
        >
          {title}
        </div>
      );
    }

    // harvard-ivy-ats, wallstreet-finance, uk-london-classic, oxford-academic-cv, compact-single-page
    return (
      <div
        data-cv-heading="true"
        style={{
          fontSize: `${basePt + 0.5}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.7px',
          color: templateKey === 'harvard-ivy-ats' ? '#000000' : primaryColor,
          borderBottom: `1px solid ${templateKey === 'harvard-ivy-ats' ? '#000000' : primaryColor}`,
          paddingBottom: '2px',
          marginBottom: `${6 * sp}px`,
          marginTop: `${9 * sp}px`,
        }}
      >
        {title}
      </div>
    );
  };

  // Custom Nordic Timeline renderer for Experience & Education
  const renderNordicTimeline = (sec: any) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${8 * sp}px`, paddingLeft: '6px', borderLeft: `1.5px solid #e2e8f0` }}>
      {sec.items.map((item: any, idx: number) => {
        const dateRange = formatDateRange(item.startDate, item.endDate, item.current);
        const heading =
          sec.type === 'education'
            ? [item.degree, item.field].filter(Boolean).join(' in ')
            : item.role || item.title;
        const sub = sec.type === 'education' ? item.institution : item.company;
        const lines = splitLines(item.description);
        return (
          <div key={idx} style={{ position: 'relative', paddingLeft: '12px' }}>
            <span
              style={{
                position: 'absolute',
                left: '-10.5px',
                top: '5px',
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: primaryColor,
                border: '2px solid #ffffff',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ fontWeight: 700, fontSize: `${basePt}pt`, color: '#0f172a' }}>{heading}</span>
              {dateRange && (
                <span style={{ fontSize: `${basePt - 1.2}pt`, color: '#64748b', whiteSpace: 'nowrap' }}>{dateRange}</span>
              )}
            </div>
            {sub && (
              <div style={{ fontSize: `${basePt - 0.5}pt`, color: primaryColor, fontWeight: 600 }}>
                {sub}
                {item.location ? ` · ${item.location}` : ''}
              </div>
            )}
            {lines.length > 0 && (
              <div style={{ marginTop: '3px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {lines.map((l, lIdx) => (
                  <div key={lIdx} style={{ fontSize: `${basePt - 0.8}pt`, color: '#475569', lineHeight: 1.4 }}>
                    — {l}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  // Split secondary sections into 2 columns for Compact ATS Express
  const compactGridTypes = new Set(['certifications', 'languages', 'strengths', 'interests', 'awards']);
  const mainList =
    templateKey === 'compact-single-page'
      ? orderedSections.filter((s) => !compactGridTypes.has(s.type))
      : orderedSections;
  const compactExtras =
    templateKey === 'compact-single-page'
      ? orderedSections.filter((s) => compactGridTypes.has(s.type))
      : [];

  return (
    <div
      style={{
        width: '100%',
        minHeight: '297mm',
        boxSizing: 'border-box',
        padding: pagePadding,
        backgroundColor: '#ffffff',
        color: '#1e293b',
      }}
    >
      {/* ===================== HEADER ARCHITECTURE ===================== */}
      {templateKey === 'compact-single-page' ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: `2px solid ${primaryColor}`,
            paddingBottom: '8px',
            marginBottom: `${8 * sp}px`,
            gap: '12px',
          }}
        >
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '20pt', fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 600, color: primaryColor, marginTop: '2px' }}>
                {headline}
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right', fontSize: `${basePt - 1}pt`, color: '#475569', lineHeight: 1.35 }}>
            {contactItems.map((c, i) => (
              <div key={i}>{c}</div>
            ))}
          </div>
        </div>
      ) : templateKey === 'corporate-boardroom' ? (
        <div
          style={{
            borderTop: `4px solid ${primaryColor}`,
            borderBottom: '1px solid #cbd5e1',
            padding: '10px 0',
            marginBottom: `${10 * sp}px`,
          }}
        >
          <h1 style={{ margin: 0, fontSize: '22pt', fontWeight: 800, color: '#0f172a', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            {basics.fullName || ''}
          </h1>
          {headline && (
            <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 700, color: primaryColor, marginTop: '2px' }}>
              {headline}
            </div>
          )}
          {contactItems.length > 0 && (
            <div style={{ fontSize: `${basePt - 1}pt`, color: '#475569', marginTop: '5px', display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
              {contactItems.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </div>
          )}
        </div>
      ) : templateKey === 'silicon-valley-tech' ? (
        <div
          style={{
            borderLeft: `5px solid ${primaryColor}`,
            paddingLeft: '12px',
            marginBottom: `${10 * sp}px`,
          }}
        >
          <h1 style={{ margin: 0, fontSize: '21pt', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.3px' }}>
            {basics.fullName || ''}
          </h1>
          {headline && (
            <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 600, color: primaryColor, marginTop: '2px' }}>
              {headline}
            </div>
          )}
          {contactItems.length > 0 && (
            <div style={{ fontSize: `${basePt - 1}pt`, color: '#475569', marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
              {contactItems.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            textAlign: isCenteredHeader ? 'center' : 'left',
            borderBottom:
              templateKey === 'wallstreet-finance'
                ? '2px double #0f172a'
                : templateKey === 'nordic-minimal-clean'
                ? '1px solid #e2e8f0'
                : `1.5px solid ${primaryColor}`,
            paddingBottom: `${8 * sp}px`,
            marginBottom: `${8 * sp}px`,
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: templateKey === 'nordic-minimal-clean' ? '22pt' : '20pt',
              fontWeight: templateKey === 'nordic-minimal-clean' ? 700 : 800,
              letterSpacing: isCenteredHeader ? '0.8px' : '0.2px',
              textTransform: isCenteredHeader ? 'uppercase' : 'none',
              color: templateKey === 'harvard-ivy-ats' ? '#000000' : primaryColor,
            }}
          >
            {basics.fullName || ''}
          </h1>
          {headline && (
            <div
              style={{
                fontSize: `${basePt + 0.5}pt`,
                fontWeight: 600,
                color: '#334155',
                marginTop: '2px',
              }}
            >
              {headline}
            </div>
          )}
          {contactItems.length > 0 && (
            <div
              style={{
                fontSize: `${basePt - 1}pt`,
                color: '#475569',
                marginTop: '4px',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: isCenteredHeader ? 'center' : 'flex-start',
                gap: '2px 8px',
              }}
            >
              {contactItems.map((item, idx) => (
                <span key={idx}>
                  {item}
                  {idx < contactItems.length - 1 ? '  •' : ''}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== SUMMARY / PERSONAL PROFILE ===================== */}
      {basics.summary && (
        <div style={{ marginBottom: `${6 * sp}px` }}>
          {templateKey !== 'wallstreet-finance' &&
            renderSectionHeading(
              templateKey === 'uk-london-classic'
                ? 'Personal Profile'
                : templateKey === 'corporate-boardroom'
                ? 'Executive Summary'
                : templateKey === 'simple-everyday'
                ? 'About Me'
                : 'Professional Summary'
            )}
          <p
            style={{
              margin: 0,
              fontSize: `${basePt - 0.5}pt`,
              lineHeight: 1.45,
              color: '#334155',
              textAlign: isCenteredHeader ? 'justify' : 'left',
              whiteSpace: 'pre-wrap',
            }}
          >
            {basics.summary}
          </p>
        </div>
      )}

      {/* ===================== MAIN SECTIONS ===================== */}
      {mainList.map((sec) => {
        const skillStyle =
          templateKey === 'silicon-valley-tech' || templateKey === 'compact-single-page'
            ? 'pills'
            : templateKey === 'simple-everyday' || templateKey === 'fresh-graduate-starter'
            ? 'grid'
            : 'inline';

        return (
          <div key={sec.id}>
            {renderSectionHeading(sec.title)}
            {templateKey === 'nordic-minimal-clean' && (sec.type === 'experience' || sec.type === 'education')
              ? renderNordicTimeline(sec)
              : renderStandardSectionItems(sec, primaryColor, basePt, sp, {
                  skillStyle,
                  bulletChar: templateKey === 'silicon-valley-tech' ? '▸' : '•',
                })}
          </div>
        );
      })}

      {/* Compact ATS 2-column footer extras */}
      {compactExtras.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginTop: `${4 * sp}px` }}>
          {compactExtras.map((sec) => (
            <div key={sec.id}>
              {renderSectionHeading(sec.title)}
              {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills' })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

