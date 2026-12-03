import React from 'react';
import type { TemplateProps } from '@/lib/renderer/types';
import {
  getCandidateHeadline,
  getPhotoRadius,
  getVisibleSections,
  hexToRgba,
  renderStandardSectionItems,
} from './shared';

interface Props extends TemplateProps {
  templateKey: string;
}

export const SidebarAndEditorialCollection: React.FC<Props> = ({
  templateKey,
  data,
  config,
}) => {
  const { basics, sections } = data;
  const primaryColor = config.primaryColor || '#4F46E5';
  const sp = config.spacingScale || 1.0;
  const basePt = config.fontSizePt || 9.5;
  const headline = getCandidateHeadline(basics);
  const visibleSections = getVisibleSections(sections);
  const showPhoto = config.showPhoto !== false && Boolean(basics.photoUrl);

  const sidebarTypes = new Set(['skills', 'languages', 'certifications', 'strengths', 'interests']);
  // For trades-hospitality-pro, also keep education in main or certifications in sidebar
  const sidebarSections = visibleSections.filter((s) =>
    templateKey === 'management-consultant'
      ? s.type === 'skills' || s.type === 'education' || s.type === 'languages' || s.type === 'certifications'
      : sidebarTypes.has(s.type)
  );
  const mainSections = visibleSections.filter((s) => !sidebarSections.includes(s));

  const photoShape = (config as any).photoShape;
  const defaultRadius =
    templateKey === 'berlin-euro-modern' || templateKey === 'bold-editorial-magazine'
      ? '4px'
      : templateKey === 'studio-designer-portfolio'
      ? '14px'
      : '50%';
  const photoRadius = getPhotoRadius(photoShape, defaultRadius);

  const renderPhoto = (sizeMm = 32, borderHex = primaryColor) => {
    if (!showPhoto || !basics.photoUrl) return null;
    return (
      <div
        data-cv-photo="true"
        style={{
          width: `${sizeMm}mm`,
          height: `${templateKey === 'bold-editorial-magazine' ? sizeMm * 1.15 : sizeMm}mm`,
          margin: '0 auto 10px auto',
          borderRadius: photoRadius,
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

  const renderContactList = (dark = false) => {
    const color = dark ? '#cbd5e1' : '#334155';
    const labelColor = dark ? '#ffffff' : primaryColor;
    return (
      <div style={{ fontSize: `${basePt - 0.8}pt`, color, lineHeight: 1.5, wordBreak: 'break-word' }}>
        {basics.phone && (
          <div>
            <strong style={{ color: labelColor }}>Phone:</strong> {basics.phone}
          </div>
        )}
        {basics.email && (
          <div>
            <strong style={{ color: labelColor }}>Email:</strong> {basics.email}
          </div>
        )}
        {basics.location && (
          <div>
            <strong style={{ color: labelColor }}>Location:</strong> {basics.location}
          </div>
        )}
        {basics.linkedin && (
          <div>
            <strong style={{ color: labelColor }}>LinkedIn:</strong>{' '}
            {basics.linkedin.replace(/^https?:\/\/(www\.)?/, '')}
          </div>
        )}
        {basics.website && (
          <div>
            <strong style={{ color: labelColor }}>Portfolio:</strong>{' '}
            {basics.website.replace(/^https?:\/\/(www\.)?/, '')}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // 1. STUDIO DESIGNER DARK RAIL (Full-bleed dark slate left rail)
  // =========================================================================
  if (templateKey === 'studio-designer-portfolio') {
    return (
      <div style={{ display: 'flex', flexDirection: 'row', width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff' }}>
        {/* Left Dark Rail */}
        <div
          style={{
            width: '34%',
            backgroundColor: '#0f172a',
            color: '#f8fafc',
            padding: '14mm 9mm',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: `${12 * sp}px`,
          }}
        >
          {renderPhoto(34, primaryColor)}

          <div>
            <div data-cv-heading="true" data-cv-dark="true" style={{ fontSize: `${basePt}pt`, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.2px', color: primaryColor, marginBottom: '6px' }}>
              Contact
            </div>
            {renderContactList(true)}
          </div>

          {sidebarSections.map((sec) => (
            <div key={sec.id}>
              <div data-cv-heading="true" data-cv-dark="true" style={{ fontSize: `${basePt}pt`, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1.2px', color: primaryColor, marginBottom: '6px' }}>
                {sec.title}
              </div>
              {renderStandardSectionItems(sec, primaryColor, basePt, sp, {
                skillStyle: 'pills',
                darkText: true,
              })}
            </div>
          ))}
        </div>

        {/* Right Content Canvas */}
        <div style={{ width: '66%', padding: '14mm 14mm', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: `${10 * sp}px` }}>
          <div style={{ borderBottom: `3px solid ${primaryColor}`, paddingBottom: '10px' }}>
            <h1 style={{ margin: 0, fontSize: '24pt', fontWeight: 800, color: '#0f172a', lineHeight: 1.05 }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 1.5}pt`, fontWeight: 600, color: primaryColor, marginTop: '4px' }}>
                {headline}
              </div>
            )}
          </div>

          {basics.summary && (
            <div>
              <div data-cv-heading="true" style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#0f172a', marginBottom: '4px' }}>
                About
              </div>
              <p data-cv-body="true" style={{ margin: 0, fontSize: `${basePt - 0.5}pt`, lineHeight: 1.48, color: '#475569' }}>
                {basics.summary}
              </p>
            </div>
          )}

          {mainSections.map((sec) => (
            <div key={sec.id}>
              <div
                data-cv-heading="true"
                style={{
                  fontSize: `${basePt + 0.5}pt`,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  color: primaryColor,
                  borderBottom: '1px solid #e2e8f0',
                  paddingBottom: '3px',
                  marginBottom: `${6 * sp}px`,
                }}
              >
                {sec.title}
              </div>
              {renderStandardSectionItems(sec, primaryColor, basePt, sp)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. BERLIN EURO MODERN (Left 6px geometric accent bar + top header + 2-col body)
  // =========================================================================
  if (templateKey === 'berlin-euro-modern') {
    return (
      <div
        style={{
          width: '100%',
          minHeight: '297mm',
          boxSizing: 'border-box',
          backgroundColor: '#ffffff',
          borderLeft: `8px solid ${primaryColor}`,
          padding: '12mm 14mm',
          display: 'flex',
          flexDirection: 'column',
          gap: `${10 * sp}px`,
        }}
      >
        {/* Header Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px solid #cbd5e1', paddingBottom: '10px', gap: '16px' }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '23pt', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.3px' }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 600, color: primaryColor, marginTop: '2px' }}>
                {headline}
              </div>
            )}
            <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '4px 12px', fontSize: `${basePt - 0.8}pt`, color: '#475569' }}>
              {basics.location && <span>{basics.location}</span>}
              {basics.phone && <span>{basics.phone}</span>}
              {basics.email && <span>{basics.email}</span>}
              {basics.linkedin && <span>{basics.linkedin.replace(/^https?:\/\/(www\.)?/, '')}</span>}
            </div>
          </div>
          {showPhoto && basics.photoUrl && (
            <div style={{ width: '28mm', height: '32mm', borderRadius: photoRadius, overflow: 'hidden', border: `2px solid ${primaryColor}`, flexShrink: 0 }}>
              <img src={basics.photoUrl} alt={basics.fullName || 'Photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
        </div>

        {/* Summary */}
        {basics.summary && (
          <div style={{ backgroundColor: hexToRgba(primaryColor, 0.05), padding: '8px 12px', borderRadius: '6px', borderLeft: `3px solid ${primaryColor}` }}>
            <p style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.45, color: '#1e293b' }}>
              {basics.summary}
            </p>
          </div>
        )}

        {/* Two-column body (64% Main / 36% Sidebar) */}
        <div style={{ display: 'grid', gridTemplateColumns: '64% 36%', gap: '16px', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${9 * sp}px` }}>
            {mainSections.map((sec) => (
              <div key={sec.id}>
                <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 700, textTransform: 'uppercase', color: primaryColor, borderBottom: `1.5px solid ${primaryColor}`, paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
                  {sec.title}
                </div>
                {renderStandardSectionItems(sec, primaryColor, basePt, sp)}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: `${9 * sp}px`, borderLeft: '1px solid #e2e8f0', paddingLeft: '12px' }}>
            {sidebarSections.map((sec) => (
              <div key={sec.id}>
                <div style={{ fontSize: `${basePt + 0.3}pt`, fontWeight: 700, textTransform: 'uppercase', color: primaryColor, borderBottom: '1px solid #cbd5e1', paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
                  {sec.title}
                </div>
                {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills' })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. MANAGEMENT CONSULTANT (White Main Left 66% + Soft Slate Right Sidebar 34%)
  // =========================================================================
  if (templateKey === 'management-consultant') {
    return (
      <div style={{ display: 'flex', flexDirection: 'row', width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff' }}>
        {/* Left Main Content */}
        <div style={{ width: '66%', padding: '13mm 13mm', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: `${10 * sp}px` }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '22pt', fontWeight: 800, color: primaryColor }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 600, color: '#475569', marginTop: '2px' }}>
                {headline}
              </div>
            )}
          </div>

          {basics.summary && (
            <div style={{ borderTop: `2px solid ${primaryColor}`, paddingTop: '8px' }}>
              <div style={{ fontSize: `${basePt}pt`, fontWeight: 700, textTransform: 'uppercase', color: primaryColor, marginBottom: '4px' }}>
                Executive Profile
              </div>
              <p style={{ margin: 0, fontSize: `${basePt - 0.5}pt`, lineHeight: 1.48, color: '#334155', textAlign: 'justify' }}>
                {basics.summary}
              </p>
            </div>
          )}

          {mainSections.map((sec) => (
            <div key={sec.id}>
              <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 700, textTransform: 'uppercase', color: primaryColor, borderBottom: `1.5px solid ${primaryColor}`, paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
                {sec.title}
              </div>
              {renderStandardSectionItems(sec, primaryColor, basePt, sp)}
            </div>
          ))}
        </div>

        {/* Right Tinted Sidebar */}
        <div
          style={{
            width: '34%',
            backgroundColor: '#f8fafc',
            borderLeft: '1px solid #e2e8f0',
            padding: '13mm 9mm',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: `${11 * sp}px`,
          }}
        >
          {renderPhoto(30, primaryColor)}

          <div>
            <div style={{ fontSize: `${basePt}pt`, fontWeight: 700, textTransform: 'uppercase', color: primaryColor, borderBottom: '1px solid #cbd5e1', paddingBottom: '2px', marginBottom: '6px' }}>
              Contact
            </div>
            {renderContactList(false)}
          </div>

          {sidebarSections.map((sec) => (
            <div key={sec.id}>
              <div style={{ fontSize: `${basePt}pt`, fontWeight: 700, textTransform: 'uppercase', color: primaryColor, borderBottom: '1px solid #cbd5e1', paddingBottom: '2px', marginBottom: '6px' }}>
                {sec.title}
              </div>
              {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills' })}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. BOLD EDITORIAL MAGAZINE (Oversized Masthead + Left Rail + Pull-Quote)
  // =========================================================================
  if (templateKey === 'bold-editorial-magazine') {
    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff', padding: '11mm 13mm', display: 'flex', flexDirection: 'column', gap: `${10 * sp}px` }}>
        {/* Editorial Masthead */}
        <div style={{ borderTop: `4px solid #0f172a`, borderBottom: `2px solid ${primaryColor}`, padding: '8px 0' }}>
          <h1 style={{ margin: 0, fontSize: '26pt', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.5px', lineHeight: 1.02 }}>
            {basics.fullName || ''}
          </h1>
          {headline && (
            <div style={{ fontSize: `${basePt + 1.5}pt`, fontWeight: 600, fontStyle: 'italic', color: primaryColor, marginTop: '3px' }}>
              {headline}
            </div>
          )}
        </div>

        {/* Two-column editorial grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '32% 68%', gap: '16px', flex: 1 }}>
          {/* Left Editorial Rail */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${10 * sp}px`, borderRight: '1px solid #e2e8f0', paddingRight: '12px' }}>
            {renderPhoto(34, '#0f172a')}

            <div>
              <div style={{ fontSize: `${basePt}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, marginBottom: '5px' }}>
                Contact
              </div>
              {renderContactList(false)}
            </div>

            {sidebarSections.map((sec) => (
              <div key={sec.id}>
                <div style={{ fontSize: `${basePt}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, marginBottom: '5px' }}>
                  {sec.title}
                </div>
                {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills', bulletChar: '▪' })}
              </div>
            ))}
          </div>

          {/* Right Main Story Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${10 * sp}px` }}>
            {basics.summary && (
              <div style={{ backgroundColor: hexToRgba(primaryColor, 0.06), padding: '10px 12px', borderLeft: `4px solid ${primaryColor}` }}>
                <p style={{ margin: 0, fontSize: `${basePt}pt`, fontStyle: 'italic', lineHeight: 1.48, color: '#1e293b' }}>
                  {basics.summary}
                </p>
              </div>
            )}

            {mainSections.map((sec) => (
              <div key={sec.id}>
                <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', color: '#0f172a', borderBottom: `1.5px solid ${primaryColor}`, paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
                  {sec.title}
                </div>
                {renderStandardSectionItems(sec, primaryColor, basePt, sp, { bulletChar: '▪' })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. TRADES & HOSPITALITY PRO (Warm Left Sidebar + Competency Highlights)
  // =========================================================================
  return (
    <div style={{ display: 'flex', flexDirection: 'row', width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff' }}>
      {/* Warm Left Sidebar */}
      <div
        style={{
          width: '34%',
          backgroundColor: hexToRgba(primaryColor, 0.08),
          borderRight: `2px solid ${hexToRgba(primaryColor, 0.25)}`,
          padding: '12mm 9mm',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: `${10 * sp}px`,
        }}
      >
        {renderPhoto(32, primaryColor)}

        <div>
          <div style={{ fontSize: `${basePt}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, marginBottom: '5px' }}>
            Contact Info
          </div>
          {renderContactList(false)}
        </div>

        {sidebarSections.map((sec) => (
          <div key={sec.id}>
            <div style={{ fontSize: `${basePt}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, borderBottom: `1px solid ${hexToRgba(primaryColor, 0.35)}`, paddingBottom: '2px', marginBottom: '5px' }}>
              {sec.title}
            </div>
            {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills' })}
          </div>
        ))}
      </div>

      {/* Right Main Column */}
      <div style={{ width: '66%', padding: '12mm 13mm', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: `${9 * sp}px` }}>
        <div style={{ borderBottom: `2.5px solid ${primaryColor}`, paddingBottom: '8px' }}>
          <h1 style={{ margin: 0, fontSize: '22pt', fontWeight: 800, color: '#0f172a' }}>
            {basics.fullName || ''}
          </h1>
          {headline && (
            <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 700, color: primaryColor, marginTop: '2px' }}>
              {headline}
            </div>
          )}
        </div>

        {basics.summary && (
          <div>
            <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, marginBottom: '4px' }}>
              Profile Summary
            </div>
            <p style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.45, color: '#334155' }}>
              {basics.summary}
            </p>
          </div>
        )}

        {mainSections.map((sec) => (
          <div key={sec.id}>
            <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, borderBottom: '1px solid #e2e8f0', paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
              {sec.title}
            </div>
            {renderStandardSectionItems(sec, primaryColor, basePt, sp)}
          </div>
        ))}
      </div>
    </div>
  );
};

