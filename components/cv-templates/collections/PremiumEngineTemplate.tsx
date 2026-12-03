import React from 'react';
import type { TemplateProps } from '@/lib/renderer/types';
import { formatDateRange } from '@/lib/renderer/styles';
import { PREMIUM_BLUEPRINTS, type PremiumBlueprint } from '@/templates/premium-80-catalog';
import { templateSupportsPhoto } from '@/templates/registry';
import {
  getCandidateHeadline,
  getPhotoRadius,
  getVisibleSections,
  hexToRgba,
  renderStandardSectionItems,
  splitLines,
} from './shared';

interface Props extends TemplateProps {
  templateKey: string;
}

const LEVEL_WIDTH: Record<string, string> = {
  expert: '95%',
  advanced: '82%',
  intermediate: '68%',
  beginner: '45%',
};

function getInitials(name?: string): string {
  if (!name || !name.trim()) return 'CV';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const PremiumEngineTemplate: React.FC<Props> = ({ templateKey, data, config }) => {
  const bp: PremiumBlueprint = PREMIUM_BLUEPRINTS[templateKey] || {
    layoutMode: 'ats-clean',
    sectionStyle: 'underline',
    skillStyle: 'pills',
    bulletChar: '•',
    canvasBg: '#ffffff',
    accentSecondary: '#0F172A',
    domainProfile: 'software_engineer',
  };

  const { basics, sections } = data;
  const primaryColor = config.primaryColor || '#2563EB';
  const secondaryColor = bp.accentSecondary || '#0F172A';
  const sp = config.spacingScale || 1.0;
  const basePt = config.fontSizePt || 9.5;
  const headline = getCandidateHeadline(basics);
  const visibleSections = getVisibleSections(sections);
  const canShowPhoto =
    templateSupportsPhoto(templateKey) &&
    config.showPhoto !== false &&
    Boolean(basics.photoUrl);
  const photoShape = (config as any).photoShape;
  const photoPosition = (config as any).photoPosition || 'right';
  const showSkillLevels = (config as any).showSkillLevels !== false;

  const contactItems = [
    basics.phone,
    basics.email,
    basics.location,
    basics.linkedin ? basics.linkedin.replace(/^https?:\/\/(www\.)?/, '') : null,
    basics.website ? basics.website.replace(/^https?:\/\/(www\.)?/, '') : null,
  ].filter(Boolean) as string[];

  // Priority ordering
  const orderedSections = (() => {
    const p = bp.orderPriority;
    if (!p || p === 'default') return visibleSections;
    const map: Record<string, Record<string, number>> = {
      'education-first': { education: 1, projects: 2, skills: 3, experience: 4, certifications: 5 },
      'skills-first': { skills: 1, certifications: 2, experience: 3, projects: 4, education: 5 },
      'strengths-first': { strengths: 1, skills: 2, experience: 3, education: 4 },
      'projects-first': { projects: 1, experience: 2, skills: 3, education: 4 },
    };
    const weights = map[p] || {};
    return [...visibleSections].sort((a, b) => (weights[a.type] || 10) - (weights[b.type] || 10));
  })();

  const renderSectionTitle = (title: string, index: number, dark = false) => {
    const textCol = dark ? '#ffffff' : primaryColor;
    const ruleCol = dark ? 'rgba(255,255,255,0.28)' : hexToRgba(primaryColor, 0.28);

    if (bp.sectionStyle === 'numbered-swiss') {
      const idxStr = String(index + 1).padStart(2, '0');
      return (
        <div
          data-cv-heading="true"
          data-cv-dark={dark ? 'true' : undefined}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '8px',
            borderBottom: `2px solid ${dark ? '#ffffff' : '#0f172a'}`,
            paddingBottom: '3px',
            marginBottom: `${6 * sp}px`,
            marginTop: `${9 * sp}px`,
          }}
        >
          <span style={{ fontSize: `${basePt - 1}pt`, fontWeight: 800, color: primaryColor }}>
            {idxStr} /
          </span>
          <span style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', color: dark ? '#ffffff' : '#0f172a' }}>
            {title}
          </span>
        </div>
      );
    }

    if (bp.sectionStyle === 'pill-badge') {
      return (
        <div style={{ marginTop: `${9 * sp}px`, marginBottom: `${6 * sp}px` }}>
          <span
            data-cv-heading="true"
            data-cv-dark={dark ? 'true' : undefined}
            style={{
              display: 'inline-block',
              fontSize: `${basePt - 0.3}pt`,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              padding: '3px 10px',
              borderRadius: '999px',
              backgroundColor: dark ? 'rgba(255,255,255,0.16)' : hexToRgba(primaryColor, 0.12),
              color: dark ? '#ffffff' : primaryColor,
            }}
          >
            {title}
          </span>
        </div>
      );
    }

    if (bp.sectionStyle === 'left-bar') {
      return (
        <div
          data-cv-heading="true"
          data-cv-dark={dark ? 'true' : undefined}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            marginTop: `${9 * sp}px`,
            marginBottom: `${6 * sp}px`,
          }}
        >
          <span
            style={{
              width: '4px',
              height: '13px',
              backgroundColor: primaryColor,
              borderRadius: '2px',
              display: 'inline-block',
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', color: dark ? '#ffffff' : '#0f172a' }}>
            {title}
          </span>
          <div style={{ flex: 1, height: '1px', backgroundColor: ruleCol }} />
        </div>
      );
    }

    if (bp.sectionStyle === 'filled-strip') {
      return (
        <div
          data-cv-heading="true"
          data-cv-dark={dark ? 'true' : undefined}
          style={{
            fontSize: `${basePt}pt`,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.8px',
            color: textCol,
            backgroundColor: dark ? 'rgba(255,255,255,0.1)' : hexToRgba(primaryColor, 0.08),
            borderLeft: `3px solid ${primaryColor}`,
            padding: '3px 8px',
            marginTop: `${9 * sp}px`,
            marginBottom: `${6 * sp}px`,
          }}
        >
          {title}
        </div>
      );
    }

    if (bp.sectionStyle === 'dotted-rule') {
      return (
        <div
          data-cv-heading="true"
          data-cv-dark={dark ? 'true' : undefined}
          style={{
            fontSize: `${basePt + 0.4}pt`,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '1px',
            color: textCol,
            borderBottom: `1.5px dotted ${ruleCol}`,
            paddingBottom: '3px',
            marginTop: `${9 * sp}px`,
            marginBottom: `${6 * sp}px`,
          }}
        >
          {title}
        </div>
      );
    }

    if (bp.sectionStyle === 'minimal-caps') {
      return (
        <div
          data-cv-heading="true"
          data-cv-dark={dark ? 'true' : undefined}
          style={{
            fontSize: `${basePt - 0.5}pt`,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '2px',
            color: textCol,
            marginTop: `${10 * sp}px`,
            marginBottom: `${5 * sp}px`,
          }}
        >
          {title}
        </div>
      );
    }

    // underline default
    return (
      <div
        data-cv-heading="true"
        data-cv-dark={dark ? 'true' : undefined}
        style={{
          fontSize: `${basePt + 0.4}pt`,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.7px',
          color: textCol,
          borderBottom: `1.5px solid ${dark ? 'rgba(255,255,255,0.35)' : primaryColor}`,
          paddingBottom: '2px',
          marginTop: `${9 * sp}px`,
          marginBottom: `${6 * sp}px`,
        }}
      >
        {title}
      </div>
    );
  };

  const renderSkillsBody = (sec: any, dark = false) => {
    const ds = sec?.displayStyle || 'auto';
    const hasDescriptions = (sec.items || []).some((sk: any) => typeof sk !== 'string' && Boolean(sk?.description?.trim()));

    if (ds === 'auto' && !hasDescriptions && bp.skillStyle === 'bars') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          {sec.items.map((sk: any, idx: number) => {
            const name = typeof sk === 'string' ? sk : sk.name;
            const width = LEVEL_WIDTH[(sk?.level || '').toLowerCase()] || '84%';
            return (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: `${basePt - 1}pt`, fontWeight: 600, color: dark ? '#f1f5f9' : '#1e293b', marginBottom: '2px' }}>
                  <span>{name}</span>
                  {showSkillLevels && sk.level && <span style={{ fontSize: `${basePt - 1.5}pt`, opacity: 0.75 }}>{sk.level}</span>}
                </div>
                <div style={{ height: '5px', width: '100%', backgroundColor: dark ? 'rgba(255,255,255,0.16)' : '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width, backgroundColor: primaryColor, borderRadius: '999px' }} />
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if ((ds === 'auto' && !hasDescriptions && bp.skillStyle === 'tags-outline') || ds === 'tags') {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 6px' }}>
          {sec.items.map((sk: any, idx: number) => {
            const name = typeof sk === 'string' ? sk : sk.name;
            return (
              <span
                key={idx}
                style={{
                  fontSize: `${basePt - 1.1}pt`,
                  fontWeight: 600,
                  padding: '2px 7px',
                  borderRadius: '4px',
                  color: dark ? '#f8fafc' : '#1e293b',
                  border: `1px solid ${dark ? 'rgba(255,255,255,0.3)' : hexToRgba(primaryColor, 0.45)}`,
                }}
              >
                {name}
                {showSkillLevels && sk?.level ? ` · ${sk.level}` : ''}
              </span>
            );
          })}
        </div>
      );
    }

    return renderStandardSectionItems(sec, primaryColor, basePt, sp, {
      skillStyle: bp.skillStyle === 'grid' ? 'grid' : bp.skillStyle === 'inline' ? 'inline' : 'pills',
      bulletChar: bp.bulletChar,
      darkText: dark,
      showSkillLevels,
    });
  };

  const renderSectionBody = (sec: any, dark = false) => {
    if (sec.type === 'skills') {
      return renderSkillsBody(sec, dark);
    }
    if (bp.layoutMode === 'timeline-spine' && (sec.type === 'experience' || sec.type === 'education')) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${7 * sp}px`, paddingLeft: '7px', borderLeft: `2px solid ${hexToRgba(primaryColor, 0.28)}` }}>
          {sec.items.map((item: any, idx: number) => {
            const dateRange = formatDateRange(item.startDate, item.endDate, item.current);
            const titleText =
              sec.type === 'education'
                ? [item.degree, item.field].filter(Boolean).join(' in ')
                : item.role || item.title;
            const subText = sec.type === 'education' ? item.institution : item.company;
            const lines = splitLines(item.description);
            return (
              <div key={idx} style={{ position: 'relative', paddingLeft: '12px' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: '-12px',
                    top: '4px',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: primaryColor,
                    border: '2px solid #ffffff',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                  <span style={{ fontWeight: 700, fontSize: `${basePt}pt`, color: '#0f172a' }}>{titleText}</span>
                  {dateRange && (
                    <span style={{ fontSize: `${basePt - 1.2}pt`, color: '#64748b', whiteSpace: 'nowrap' }}>{dateRange}</span>
                  )}
                </div>
                {subText && (
                  <div style={{ fontSize: `${basePt - 0.5}pt`, fontWeight: 600, color: primaryColor }}>
                    {subText}
                    {item.location ? ` · ${item.location}` : ''}
                  </div>
                )}
                {lines.length > 0 && (
                  <div style={{ marginTop: '2px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {lines.map((l, lIdx) => (
                      <div key={lIdx} style={{ fontSize: `${basePt - 0.7}pt`, color: '#334155', lineHeight: 1.4 }}>
                        {bp.bulletChar} {l}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    return renderStandardSectionItems(sec, primaryColor, basePt, sp, {
      skillStyle: bp.skillStyle === 'grid' ? 'grid' : bp.skillStyle === 'inline' ? 'inline' : 'pills',
      bulletChar: bp.bulletChar,
      darkText: dark,
      showSkillLevels,
    });
  };

  const renderPhotoBox = (sizeMm = 30, borderHex = primaryColor) => {
    if (!canShowPhoto || !basics.photoUrl) return null;
    const radius = getPhotoRadius(photoShape, bp.layoutMode === 'editorial-frame' ? '4px' : '50%');
    return (
      <div
        data-cv-photo="true"
        style={{
          width: `${sizeMm}mm`,
          height: `${bp.layoutMode === 'editorial-frame' ? sizeMm * 1.15 : sizeMm}mm`,
          borderRadius: radius,
          overflow: 'hidden',
          border: `2.5px solid ${borderHex}`,
          backgroundColor: '#f1f5f9',
          flexShrink: 0,
        }}
      >
        <img
          src={basics.photoUrl}
          alt={basics.fullName || 'Profile'}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
    );
  };

  // =========================================================================
  // SIDEBAR LAYOUTS (split-sidebar-left / split-sidebar-right / editorial-frame / monogram-header)
  // =========================================================================
  if (
    bp.layoutMode === 'split-sidebar-left' ||
    bp.layoutMode === 'split-sidebar-right' ||
    bp.layoutMode === 'editorial-frame' ||
    bp.layoutMode === 'monogram-header' ||
    (bp.layoutMode === 'ribbon-header' && (bp.sidebarBgStyle === 'soft-tint' || bp.sidebarBgStyle === 'bordered'))
  ) {
    const sidebarRight = bp.layoutMode === 'split-sidebar-right' || bp.layoutMode === 'monogram-header';
    const isDarkSidebar = bp.sidebarBgStyle === 'solid-dark' || bp.sidebarBgStyle === 'solid-primary';
    const sidebarBg =
      bp.sidebarBgStyle === 'solid-dark'
        ? '#0f172a'
        : bp.sidebarBgStyle === 'solid-primary'
        ? primaryColor
        : bp.sidebarBgStyle === 'warm-cream'
        ? '#faf7f2'
        : bp.sidebarBgStyle === 'bordered'
        ? '#ffffff'
        : hexToRgba(primaryColor, 0.06);

    const sidebarTypes = new Set(['skills', 'languages', 'certifications', 'strengths', 'interests']);
    const sidebarSections = orderedSections.filter((s) => sidebarTypes.has(s.type));
    const mainSections = orderedSections.filter((s) => !sidebarTypes.has(s.type));

    const sidebarColumn = (
      <div
        style={{
          width: '34%',
          backgroundColor: sidebarBg,
          color: isDarkSidebar ? '#f8fafc' : '#1e293b',
          padding: '12mm 9mm',
          boxSizing: 'border-box',
          borderRight: !sidebarRight && bp.sidebarBgStyle === 'bordered' ? '1px solid #cbd5e1' : 'none',
          borderLeft: sidebarRight && bp.sidebarBgStyle === 'bordered' ? '1px solid #cbd5e1' : 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: `${9 * sp}px`,
        }}
      >
        {canShowPhoto && (
          <div
            style={{
              display: 'flex',
              justifyContent:
                photoPosition === 'left'
                  ? 'flex-start'
                  : photoPosition === 'right'
                  ? 'flex-end'
                  : 'center',
              marginBottom: '4px',
            }}
          >
            {renderPhotoBox(31, isDarkSidebar ? '#ffffff' : primaryColor)}
          </div>
        )}

        <div>
          {renderSectionTitle('Contact', 0, isDarkSidebar)}
          <div style={{ fontSize: `${basePt - 0.9}pt`, lineHeight: 1.5, color: isDarkSidebar ? '#e2e8f0' : '#334155', wordBreak: 'break-word' }}>
            {contactItems.map((c, i) => (
              <div key={i} style={{ marginBottom: '2px' }}>
                {c}
              </div>
            ))}
          </div>
        </div>

        {sidebarSections.map((sec, idx) => (
          <div key={sec.id}>
            {renderSectionTitle(sec.title, idx + 1, isDarkSidebar)}
            {renderSectionBody(sec, isDarkSidebar)}
          </div>
        ))}
      </div>
    );

    const mainColumn = (
      <div style={{ width: '66%', padding: '12mm 13mm', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: `${7 * sp}px` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: `2px solid ${primaryColor}`, paddingBottom: '8px' }}>
          {bp.layoutMode === 'monogram-header' && (
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                backgroundColor: primaryColor,
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '15pt',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {getInitials(basics.fullName)}
            </div>
          )}
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '21pt', fontWeight: 800, color: '#0f172a', lineHeight: 1.08 }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 0.8}pt`, fontWeight: 600, color: primaryColor, marginTop: '2px' }}>
                {headline}
              </div>
            )}
          </div>
        </div>

        {basics.summary && (
          <div>
            {renderSectionTitle('Profile', 0, false)}
            <p style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.48, color: '#334155' }}>
              {basics.summary}
            </p>
          </div>
        )}

        {mainSections.map((sec, idx) => (
          <div key={sec.id}>
            {renderSectionTitle(sec.title, idx + 1, false)}
            {renderSectionBody(sec, false)}
          </div>
        ))}
      </div>
    );

    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: bp.canvasBg, display: 'flex', flexDirection: 'column' }}>
        {bp.layoutMode === 'ribbon-header' && (
          <div style={{ height: '6mm', width: '100%', backgroundColor: primaryColor }} />
        )}
        <div style={{ display: 'flex', flexDirection: 'row', flex: 1 }}>
          {sidebarRight ? (
            <>
              {mainColumn}
              {sidebarColumn}
            </>
          ) : (
            <>
              {sidebarColumn}
              {mainColumn}
            </>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // BANNER & HERO LAYOUTS (top-banner / gradient-hero)
  // =========================================================================
  if (bp.layoutMode === 'top-banner' || bp.layoutMode === 'gradient-hero') {
    const rightTypes = new Set(['skills', 'education', 'certifications', 'languages', 'strengths']);
    const rightSecs = orderedSections.filter((s) => rightTypes.has(s.type));
    const leftSecs = orderedSections.filter((s) => !rightTypes.has(s.type));

    const headerBg =
      bp.layoutMode === 'gradient-hero'
        ? `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`
        : primaryColor;

    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: bp.canvasBg, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            background: headerBg,
            color: '#ffffff',
            padding: '11mm 14mm',
            display: 'flex',
            flexDirection: photoPosition === 'center' ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: photoPosition === 'center' ? 'center' : 'space-between',
            textAlign: photoPosition === 'center' ? 'center' : 'left',
            gap: '16px',
          }}
        >
          {photoPosition !== 'right' && renderPhotoBox(29, 'rgba(255,255,255,0.9)')}
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '22pt', fontWeight: 800, color: '#ffffff', lineHeight: 1.08 }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 600, color: 'rgba(255,255,255,0.9)', marginTop: '3px' }}>
                {headline}
              </div>
            )}
            {contactItems.length > 0 && (
              <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', justifyContent: photoPosition === 'center' ? 'center' : 'flex-start', gap: '4px 10px', fontSize: `${basePt - 0.9}pt`, color: 'rgba(255,255,255,0.92)' }}>
                {contactItems.map((c, i) => (
                  <span key={i} style={{ backgroundColor: 'rgba(255,255,255,0.14)', padding: '2px 7px', borderRadius: '999px' }}>
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
          {photoPosition === 'right' && renderPhotoBox(29, 'rgba(255,255,255,0.9)')}
        </div>

        <div style={{ padding: '9mm 14mm', display: 'flex', flexDirection: 'column', gap: `${8 * sp}px`, flex: 1 }}>
          {basics.summary && (
            <div>
              {renderSectionTitle('Profile', 0)}
              <p style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.46, color: '#334155' }}>
                {basics.summary}
              </p>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '60% 40%', gap: '16px', flex: 1 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${6 * sp}px` }}>
              {leftSecs.map((sec, idx) => (
                <div key={sec.id}>
                  {renderSectionTitle(sec.title, idx)}
                  {renderSectionBody(sec)}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${6 * sp}px` }}>
              {rightSecs.map((sec, idx) => (
                <div key={sec.id}>
                  {renderSectionTitle(sec.title, idx)}
                  {renderSectionBody(sec)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // BENTO CARDS LAYOUT (bento-cards)
  // =========================================================================
  if (bp.layoutMode === 'bento-cards') {
    const rightTypes = new Set(['skills', 'languages', 'certifications', 'strengths']);
    const hasTwoCols = orderedSections.some((s) => rightTypes.has(s.type));
    const rightSecs = hasTwoCols ? orderedSections.filter((s) => rightTypes.has(s.type)) : [];
    const leftSecs = hasTwoCols ? orderedSections.filter((s) => !rightTypes.has(s.type)) : orderedSections;

    const cardBoxStyle: React.CSSProperties = {
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      borderRadius: '10px',
      padding: '10px 12px',
      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
    };

    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: bp.canvasBg, padding: '10mm 12mm', display: 'flex', flexDirection: 'column', gap: `${8 * sp}px` }}>
        {/* Header Bento Card */}
        <div style={{ ...cardBoxStyle, borderTop: `4px solid ${primaryColor}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '21pt', fontWeight: 800, color: '#0f172a' }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 0.8}pt`, fontWeight: 600, color: primaryColor, marginTop: '2px' }}>
                {headline}
              </div>
            )}
            {contactItems.length > 0 && (
              <div style={{ marginTop: '5px', display: 'flex', flexWrap: 'wrap', gap: '4px 10px', fontSize: `${basePt - 1}pt`, color: '#475569' }}>
                {contactItems.map((c, i) => (
                  <span key={i}>{c}</span>
                ))}
              </div>
            )}
          </div>
          {renderPhotoBox(26, primaryColor)}
        </div>

        {basics.summary && (
          <div style={cardBoxStyle}>
            <div style={{ fontSize: `${basePt - 0.2}pt`, fontWeight: 700, textTransform: 'uppercase', color: primaryColor, marginBottom: '3px' }}>
              Summary
            </div>
            <p style={{ margin: 0, fontSize: `${basePt - 0.5}pt`, lineHeight: 1.45, color: '#334155' }}>
              {basics.summary}
            </p>
          </div>
        )}

        <div style={hasTwoCols ? { display: 'grid', gridTemplateColumns: '62% 38%', gap: '10px', flex: 1 } : { display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {leftSecs.map((sec, idx) => (
              <div key={sec.id} style={cardBoxStyle}>
                <div style={{ marginTop: '-6px' }}>{renderSectionTitle(sec.title, idx)}</div>
                {renderSectionBody(sec)}
              </div>
            ))}
          </div>
          {hasTwoCols && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {rightSecs.map((sec, idx) => (
                <div key={sec.id} style={cardBoxStyle}>
                  <div style={{ marginTop: '-6px' }}>{renderSectionTitle(sec.title, idx)}</div>
                  {renderSectionBody(sec)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SINGLE COLUMN ARCHITECTURAL / SWISS / TIMELINE / FRAMED / ATS CLEAN
  // =========================================================================
  const isFramed = bp.layoutMode === 'double-border-framed';
  const isCentered = bp.headerAlign === 'center';
  const isSplit = bp.headerAlign === 'split';

  return (
    <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: bp.canvasBg, padding: isFramed ? '9mm' : '11mm 15mm' }}>
      {bp.layoutMode === 'ribbon-header' && (
        <div style={{ height: '5mm', backgroundColor: primaryColor, margin: '-11mm -15mm 8mm -15mm' }} />
      )}
      <div
        style={
          isFramed
            ? {
                border: `2px solid ${primaryColor}`,
                padding: '9mm 11mm',
                minHeight: '277mm',
                boxSizing: 'border-box',
              }
            : undefined
        }
      >
        {/* Header */}
        {isSplit ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `2px solid ${primaryColor}`, paddingBottom: '8px', marginBottom: `${8 * sp}px`, gap: '12px' }}>
            {photoPosition !== 'right' && renderPhotoBox(24, primaryColor)}
            <div style={{ flex: 1 }}>
              <h1 style={{ margin: 0, fontSize: '20pt', fontWeight: 800, color: '#0f172a' }}>
                {basics.fullName || ''}
              </h1>
              {headline && (
                <div style={{ fontSize: `${basePt + 0.6}pt`, fontWeight: 600, color: primaryColor, marginTop: '2px' }}>
                  {headline}
                </div>
              )}
            </div>
            <div style={{ textAlign: 'right', fontSize: `${basePt - 1}pt`, color: '#475569', lineHeight: 1.35 }}>
              {contactItems.map((c, i) => (
                <div key={i}>{c}</div>
              ))}
            </div>
            {photoPosition === 'right' && renderPhotoBox(24, primaryColor)}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: isCentered ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: isCentered ? 'center' : 'space-between',
              textAlign: isCentered ? 'center' : 'left',
              borderBottom: `2px solid ${primaryColor}`,
              paddingBottom: '8px',
              marginBottom: `${8 * sp}px`,
              gap: '12px',
            }}
          >
            {photoPosition !== 'right' && renderPhotoBox(24, primaryColor)}
            <div style={{ flex: 1 }}>
              <h1 style={{ margin: 0, fontSize: '21pt', fontWeight: 800, color: primaryColor, letterSpacing: isCentered ? '0.6px' : '0' }}>
                {basics.fullName || ''}
              </h1>
              {headline && (
                <div style={{ fontSize: `${basePt + 0.8}pt`, fontWeight: 600, color: '#334155', marginTop: '2px' }}>
                  {headline}
                </div>
              )}
              {contactItems.length > 0 && (
                <div style={{ marginTop: '4px', display: 'flex', flexWrap: 'wrap', justifyContent: isCentered ? 'center' : 'flex-start', gap: '2px 10px', fontSize: `${basePt - 1}pt`, color: '#475569' }}>
                  {contactItems.map((c, i) => (
                    <span key={i}>
                      {c}
                      {i < contactItems.length - 1 ? '  ·' : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {photoPosition === 'right' && renderPhotoBox(24, primaryColor)}
          </div>
        )}

        {/* Summary */}
        {basics.summary && (
          <div style={{ marginBottom: `${4 * sp}px` }}>
            {renderSectionTitle('Professional Summary', 0)}
            <p data-cv-body="true" style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.46, color: '#334155', textAlign: isCentered ? 'justify' : 'left' }}>
              {basics.summary}
            </p>
          </div>
        )}

        {/* Sections */}
        {orderedSections.map((sec, idx) => (
          <div key={sec.id}>
            {renderSectionTitle(sec.title, basics.summary ? idx + 1 : idx)}
            {renderSectionBody(sec)}
          </div>
        ))}
      </div>
    </div>
  );
};

