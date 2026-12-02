import React from 'react';
import type { TemplateProps } from '@/lib/renderer/types';
import {
  getCandidateHeadline,
  getPhotoRadius,
  getVisibleSections,
  hexToRgba,
  renderStandardSectionItems,
} from '@/components/cv-templates/collections/shared';

/**
 * Universal Dynamic Template Renderer for any Word-imported (.docx) CV template.
 * Adapts automatically to extracted 1-column or 2-column layouts, colors, fonts,
 * and strict photo gating, supporting all custom sections and displayStyle modes.
 */
export const DynamicDocxTemplate: React.FC<TemplateProps> = ({ data, config }) => {
  const { basics, sections } = data;
  const primaryColor = config.primaryColor || '#1E40AF';
  const fontFamily = config.fontFamily || "'Inter', Arial, sans-serif";
  const sp = config.spacingScale || 1.0;
  const basePt = config.fontSizePt || 9.8;
  const showSkillLevels = (config as any).showSkillLevels !== false;

  const hints = (config as any).layoutHints || {};
  const isTwoColumn = hints.columns !== 1;
  const headerCentered = hints.headerStyle === 'centered';
  const sidebarBg = hints.sidebarBg || hexToRgba(primaryColor, 0.04);

  const showPhoto = config.showPhoto !== false && Boolean(basics.photoUrl);
  const photoUrl = basics.photoUrl || '';
  const photoRadius = getPhotoRadius((config as any).photoShape, '6px');
  const candidateTitle = getCandidateHeadline(basics);
  const visibleSections = getVisibleSections(sections);

  const rightTypes = new Set(['skills', 'strengths', 'certifications', 'languages', 'interests']);
  const leftSections = isTwoColumn
    ? visibleSections.filter((s: any) => !rightTypes.has(s.type))
    : visibleSections;
  const rightSections = isTwoColumn
    ? visibleSections.filter((s: any) => rightTypes.has(s.type))
    : [];

  const contactItems = [
    basics.phone,
    basics.email,
    basics.location,
    basics.linkedin ? basics.linkedin.replace(/^https?:\/\/(www\.)?/, '') : null,
    basics.website ? basics.website.replace(/^https?:\/\/(www\.)?/, '') : null,
  ].filter(Boolean) as string[];

  const SectionHeader = ({ title }: { title: string }) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginTop: `${8 * sp}px`,
        marginBottom: `${5 * sp}px`,
      }}
    >
      <h2
        style={{
          margin: 0,
          fontSize: `${(basePt + 0.5).toFixed(1)}pt`,
          fontWeight: 700,
          letterSpacing: '0.7px',
          textTransform: 'uppercase',
          color: primaryColor,
          fontFamily,
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </h2>
      <div
        style={{
          flex: 1,
          height: '1.5px',
          backgroundColor: primaryColor,
          opacity: 0.75,
        }}
      />
    </div>
  );

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '210mm',
        minHeight: '297mm',
        boxSizing: 'border-box',
        margin: '0 auto',
        padding: '10mm 13mm',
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
          flexDirection: headerCentered ? 'column' : 'row',
          justifyContent: headerCentered ? 'center' : 'space-between',
          alignItems: 'center',
          textAlign: headerCentered ? 'center' : 'left',
          gap: '12px',
          marginBottom: `${7 * sp}px`,
          borderBottom: `2px solid ${primaryColor}`,
          paddingBottom: '8px',
        }}
      >
        <div style={{ flex: 1 }}>
          <h1
            style={{
              margin: '0 0 2px 0',
              fontSize: '21pt',
              fontWeight: 800,
              lineHeight: 1.1,
              fontFamily,
              color: '#0f172a',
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
                color: primaryColor,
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
                color: '#475569',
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

        {showPhoto && photoUrl && (
          <div
            style={{
              width: '26mm',
              height: '30mm',
              overflow: 'hidden',
              borderRadius: photoRadius,
              border: `2px solid ${primaryColor}`,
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
        )}
      </div>

      {/* SUMMARY */}
      {basics.summary && (
        <div style={{ marginBottom: `${5 * sp}px` }}>
          <SectionHeader title="Professional Summary" />
          <p
            style={{
              margin: 0,
              fontSize: `${(basePt - 0.3).toFixed(1)}pt`,
              lineHeight: 1.45,
              color: '#334155',
              textAlign: headerCentered ? 'center' : 'left',
            }}
          >
            {basics.summary}
          </p>
        </div>
      )}

      {/* BODY: 2-Column or 1-Column */}
      {isTwoColumn && rightSections.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '62% 38%',
            gap: '14px',
            flex: 1,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${4 * sp}px` }}>
            {leftSections.map((sec: any) => (
              <div key={sec.id}>
                <SectionHeader title={sec.title} />
                {renderStandardSectionItems(sec, primaryColor, basePt, sp, {
                  skillStyle: 'pills',
                  showSkillLevels,
                })}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: `${4 * sp}px`,
              backgroundColor: sidebarBg,
              padding: '6px 10px',
              borderRadius: '6px',
            }}
          >
            {rightSections.map((sec: any) => (
              <div key={sec.id}>
                <SectionHeader title={sec.title} />
                {renderStandardSectionItems(sec, primaryColor, basePt, sp, {
                  skillStyle: 'pills',
                  showSkillLevels,
                })}
              </div>
            ))}
          </div>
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
