import React from 'react';
import type { TemplateProps } from '@/lib/renderer/types';
import { formatDateRange } from '@/lib/renderer/styles';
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

export const BannerAndRegionalCollection: React.FC<Props> = ({
  templateKey,
  data,
  config,
}) => {
  const { basics, sections } = data;
  const primaryColor = config.primaryColor || '#0369A1';
  const sp = config.spacingScale || 1.0;
  const basePt = config.fontSizePt || 9.5;
  const headline = getCandidateHeadline(basics);
  const visibleSections = getVisibleSections(sections);
  const showPhoto = config.showPhoto !== false && Boolean(basics.photoUrl);
  const photoPosition = (config as any).photoPosition || 'right';
  const photoShape = (config as any).photoShape;

  const contactItems = [
    basics.phone,
    basics.email,
    basics.location,
    basics.linkedin ? basics.linkedin.replace(/^https?:\/\/(www\.)?/, '') : null,
    basics.website ? basics.website.replace(/^https?:\/\/(www\.)?/, '') : null,
  ].filter(Boolean) as string[];

  // =========================================================================
  // 1. SPLIT BANNER MODERN (Full-Width Hero Banner + 2-Column Body)
  // =========================================================================
  if (templateKey === 'split-banner-modern') {
    const rightTypes = new Set(['skills', 'education', 'certifications', 'languages', 'strengths']);
    const rightSections = visibleSections.filter((s) => rightTypes.has(s.type));
    const leftSections = visibleSections.filter((s) => !rightTypes.has(s.type));
    const radius = getPhotoRadius(photoShape, '50%');

    const bannerPhoto = showPhoto && basics.photoUrl && (
      <div
        data-cv-photo="true"
        style={{
          width: '30mm',
          height: '30mm',
          borderRadius: radius,
          overflow: 'hidden',
          border: '3px solid rgba(255,255,255,0.9)',
          flexShrink: 0,
          backgroundColor: 'rgba(255,255,255,0.15)',
        }}
      >
        <img src={basics.photoUrl} alt={basics.fullName || 'Photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    );

    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column' }}>
        {/* Full-bleed Hero Banner */}
        <div
          style={{
            backgroundColor: primaryColor,
            color: '#ffffff',
            padding: '12mm 14mm',
            display: 'flex',
            flexDirection: photoPosition === 'center' ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: photoPosition === 'center' ? 'center' : 'space-between',
            textAlign: photoPosition === 'center' ? 'center' : 'left',
            gap: '16px',
          }}
        >
          {photoPosition !== 'right' && bannerPhoto}
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '23pt', fontWeight: 800, color: '#ffffff', lineHeight: 1.08 }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 1.2}pt`, fontWeight: 600, color: 'rgba(255,255,255,0.9)', marginTop: '3px' }}>
                {headline}
              </div>
            )}
            {contactItems.length > 0 && (
              <div style={{ marginTop: '7px', display: 'flex', flexWrap: 'wrap', justifyContent: photoPosition === 'center' ? 'center' : 'flex-start', gap: '4px 12px', fontSize: `${basePt - 0.8}pt`, color: 'rgba(255,255,255,0.9)' }}>
                {contactItems.map((c, i) => (
                  <span key={i}>{c}</span>
                ))}
              </div>
            )}
          </div>
          {photoPosition === 'right' && bannerPhoto}
        </div>

        {/* Body Content */}
        <div style={{ padding: '10mm 14mm', display: 'flex', flexDirection: 'column', gap: `${9 * sp}px`, flex: 1 }}>
          {basics.summary && (
            <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
              <div data-cv-heading="true" style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, marginBottom: '3px' }}>
                Profile
              </div>
              <p data-cv-body="true" style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.45, color: '#334155' }}>
                {basics.summary}
              </p>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '60% 40%', gap: '16px', flex: 1 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${9 * sp}px` }}>
              {leftSections.map((sec) => (
                <div key={sec.id}>
                  <div data-cv-heading="true" style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, borderBottom: `2px solid ${primaryColor}`, paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
                    {sec.title}
                  </div>
                  {renderStandardSectionItems(sec, primaryColor, basePt, sp)}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: `${9 * sp}px` }}>
              {rightSections.map((sec) => (
                <div key={sec.id}>
                  <div data-cv-heading="true" style={{ fontSize: `${basePt + 0.3}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, borderBottom: `1.5px solid ${hexToRgba(primaryColor, 0.35)}`, paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
                    {sec.title}
                  </div>
                  {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills' })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. GULF & DUBAI EXECUTIVE (Dark Charcoal Header + Gold Accent + 2-Col Body)
  // =========================================================================
  if (templateKey === 'dubai-gulf-executive') {
    const rightTypes = new Set(['strengths', 'skills', 'languages', 'certifications', 'interests']);
    const sidebarSecs = visibleSections.filter((s) => rightTypes.has(s.type));
    const mainSecs = visibleSections.filter((s) => !rightTypes.has(s.type));
    const radius = getPhotoRadius(photoShape, '50%');

    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column' }}>
        {/* Prestigious Dark Executive Header */}
        <div
          style={{
            backgroundColor: '#111827',
            color: '#ffffff',
            borderBottom: `4px solid ${primaryColor}`,
            padding: '12mm 14mm',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '23pt', fontWeight: 800, letterSpacing: '0.6px', textTransform: 'uppercase', color: '#ffffff' }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 700, color: primaryColor, marginTop: '3px', letterSpacing: '0.5px' }}>
                {headline}
              </div>
            )}
            {contactItems.length > 0 && (
              <div style={{ marginTop: '7px', display: 'flex', flexWrap: 'wrap', gap: '4px 12px', fontSize: `${basePt - 0.8}pt`, color: '#d1d5db' }}>
                {contactItems.map((c, i) => (
                  <span key={i}>{c}</span>
                ))}
              </div>
            )}
          </div>
          {showPhoto && basics.photoUrl && (
            <div style={{ width: '30mm', height: '30mm', borderRadius: radius, overflow: 'hidden', border: `2.5px solid ${primaryColor}`, flexShrink: 0 }}>
              <img src={basics.photoUrl} alt={basics.fullName || 'Photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
        </div>

        <div style={{ padding: '10mm 14mm', display: 'flex', flexDirection: 'column', gap: `${9 * sp}px`, flex: 1 }}>
          {basics.summary && (
            <div>
              <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', color: '#111827', borderBottom: `1.5px solid ${primaryColor}`, paddingBottom: '2px', marginBottom: '4px' }}>
                Executive Overview
              </div>
              <p style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.48, color: '#334155', textAlign: 'justify' }}>
                {basics.summary}
              </p>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '64% 36%', gap: '16px', flex: 1 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${9 * sp}px` }}>
              {mainSecs.map((sec) => (
                <div key={sec.id}>
                  <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 800, textTransform: 'uppercase', color: '#111827', borderBottom: `1.5px solid ${primaryColor}`, paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
                    {sec.title}
                  </div>
                  {renderStandardSectionItems(sec, primaryColor, basePt, sp)}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: `${9 * sp}px`, backgroundColor: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              {sidebarSecs.map((sec) => (
                <div key={sec.id}>
                  <div style={{ fontSize: `${basePt}pt`, fontWeight: 800, textTransform: 'uppercase', color: primaryColor, borderBottom: '1px solid #cbd5e1', paddingBottom: '2px', marginBottom: `${5 * sp}px` }}>
                    {sec.title}
                  </div>
                  {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills' })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. ASIA & TOKYO STRUCTURED GRID (Bordered Tabular Cells + Corner ID Photo)
  // =========================================================================
  if (templateKey === 'tokyo-asia-structured') {
    const radius = getPhotoRadius(photoShape, '2px');
    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff', padding: '11mm 13mm', display: 'flex', flexDirection: 'column', gap: `${8 * sp}px` }}>
        {/* Structured Personal Grid Box */}
        <div style={{ border: `1.5px solid ${primaryColor}`, display: 'flex', flexDirection: 'row' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ backgroundColor: hexToRgba(primaryColor, 0.08), padding: '8px 12px', borderBottom: '1px solid #cbd5e1' }}>
              <h1 style={{ margin: 0, fontSize: '19pt', fontWeight: 800, color: primaryColor }}>
                {basics.fullName || ''}
              </h1>
              {headline && (
                <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 600, color: '#334155', marginTop: '2px' }}>
                  {headline}
                </div>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', fontSize: `${basePt - 0.8}pt`, color: '#1e293b' }}>
              {basics.email && (
                <div style={{ padding: '5px 10px', borderBottom: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0' }}>
                  <strong>Email:</strong> {basics.email}
                </div>
              )}
              {basics.phone && (
                <div style={{ padding: '5px 10px', borderBottom: '1px solid #e2e8f0' }}>
                  <strong>Phone:</strong> {basics.phone}
                </div>
              )}
              {basics.location && (
                <div style={{ padding: '5px 10px', borderRight: '1px solid #e2e8f0' }}>
                  <strong>Address:</strong> {basics.location}
                </div>
              )}
              {(basics.linkedin || basics.website) && (
                <div style={{ padding: '5px 10px', wordBreak: 'break-all' }}>
                  <strong>Link:</strong>{' '}
                  {(basics.linkedin || basics.website || '').replace(/^https?:\/\/(www\.)?/, '')}
                </div>
              )}
            </div>
          </div>

          {showPhoto && basics.photoUrl && (
            <div style={{ width: '30mm', borderLeft: `1.5px solid ${primaryColor}`, padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' }}>
              <div style={{ width: '25mm', height: '32mm', borderRadius: radius, overflow: 'hidden', border: '1px solid #94a3b8' }}>
                <img src={basics.photoUrl} alt={basics.fullName || 'ID Photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            </div>
          )}
        </div>

        {/* Summary Box */}
        {basics.summary && (
          <div style={{ border: '1px solid #cbd5e1' }}>
            <div style={{ backgroundColor: primaryColor, color: '#ffffff', fontSize: `${basePt - 0.5}pt`, fontWeight: 700, padding: '3px 10px', textTransform: 'uppercase' }}>
              Career Profile
            </div>
            <p style={{ margin: 0, padding: '7px 10px', fontSize: `${basePt - 0.5}pt`, lineHeight: 1.45, color: '#334155' }}>
              {basics.summary}
            </p>
          </div>
        )}

        {/* Tabular Sections */}
        {visibleSections.map((sec) => (
          <div key={sec.id} style={{ border: '1px solid #cbd5e1' }}>
            <div style={{ backgroundColor: hexToRgba(primaryColor, 0.1), color: primaryColor, borderBottom: '1px solid #cbd5e1', fontSize: `${basePt}pt`, fontWeight: 800, padding: '4px 10px', textTransform: 'uppercase' }}>
              {sec.title}
            </div>
            <div style={{ padding: '7px 10px' }}>
              {sec.type === 'experience' || sec.type === 'education' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${6 * sp}px` }}>
                  {sec.items.map((item: any, idx: number) => {
                    const dateRange = formatDateRange(item.startDate, item.endDate, item.current);
                    const lines = splitLines(item.description);
                    return (
                      <div key={idx} style={{ display: 'flex', gap: '12px', borderBottom: idx < sec.items.length - 1 ? '1px dashed #e2e8f0' : 'none', paddingBottom: idx < sec.items.length - 1 ? '5px' : 0 }}>
                        <div style={{ width: '115px', minWidth: '115px', fontSize: `${basePt - 0.8}pt`, fontWeight: 600, color: '#475569' }}>
                          {dateRange || '—'}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: `${basePt}pt`, fontWeight: 700, color: '#0f172a' }}>
                            {sec.type === 'education'
                              ? [item.degree, item.field].filter(Boolean).join(' in ')
                              : item.role || item.title}
                          </div>
                          <div style={{ fontSize: `${basePt - 0.6}pt`, color: primaryColor, fontWeight: 600 }}>
                            {sec.type === 'education' ? item.institution : item.company}
                            {item.location ? ` (${item.location})` : ''}
                          </div>
                          {lines.length > 0 && (
                            <div style={{ marginTop: '2px', fontSize: `${basePt - 0.7}pt`, color: '#334155' }}>
                              {lines.map((l, lIdx) => (
                                <div key={lIdx}>• {l}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'grid' })
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // =========================================================================
  // 4. LEGAL & HEALTHCARE FORMAL (Dignified Top Double Rule + Left Rectangular Portrait)
  // =========================================================================
  if (templateKey === 'legal-healthcare-formal') {
    const radius = getPhotoRadius(photoShape, '4px');
    return (
      <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff', padding: '12mm 16mm' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', borderBottom: `3px double ${primaryColor}`, paddingBottom: '10px', marginBottom: `${10 * sp}px` }}>
          {showPhoto && basics.photoUrl && (
            <div style={{ width: '28mm', height: '34mm', borderRadius: radius, overflow: 'hidden', border: `1.5px solid ${primaryColor}`, flexShrink: 0 }}>
              <img src={basics.photoUrl} alt={basics.fullName || 'Photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: '21pt', fontWeight: 700, color: primaryColor }}>
              {basics.fullName || ''}
            </h1>
            {headline && (
              <div style={{ fontSize: `${basePt + 1}pt`, fontWeight: 600, fontStyle: 'italic', color: '#334155', marginTop: '2px' }}>
                {headline}
              </div>
            )}
            <div style={{ marginTop: '5px', fontSize: `${basePt - 0.8}pt`, color: '#475569', display: 'flex', flexWrap: 'wrap', gap: '3px 12px' }}>
              {contactItems.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </div>
          </div>
        </div>

        {basics.summary && (
          <div style={{ marginBottom: `${8 * sp}px` }}>
            <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: primaryColor, borderBottom: '1px solid #cbd5e1', paddingBottom: '2px', marginBottom: '5px' }}>
              Professional Overview
            </div>
            <p style={{ margin: 0, fontSize: `${basePt - 0.4}pt`, lineHeight: 1.5, color: '#1e293b', textAlign: 'justify' }}>
              {basics.summary}
            </p>
          </div>
        )}

        {visibleSections.map((sec) => (
          <div key={sec.id} style={{ marginTop: `${9 * sp}px` }}>
            <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: primaryColor, borderBottom: '1px solid #cbd5e1', paddingBottom: '2px', marginBottom: `${6 * sp}px` }}>
              {sec.title}
            </div>
            {renderStandardSectionItems(sec, primaryColor, basePt, sp)}
          </div>
        ))}
      </div>
    );
  }

  // =========================================================================
  // 5. CLEAN PHOTO STARTER (Soft Pastel Tinted Header Card + Spacious Layout)
  // =========================================================================
  const starterRadius = getPhotoRadius(photoShape, '50%');
  return (
    <div style={{ width: '100%', minHeight: '297mm', boxSizing: 'border-box', backgroundColor: '#ffffff', padding: '12mm 15mm' }}>
      {/* Soft Pastel Profile Card */}
      <div
        style={{
          backgroundColor: hexToRgba(primaryColor, 0.08),
          border: `1px solid ${hexToRgba(primaryColor, 0.25)}`,
          borderRadius: '12px',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: photoPosition === 'center' ? 'column' : 'row',
          alignItems: 'center',
          textAlign: photoPosition === 'center' ? 'center' : 'left',
          gap: '16px',
          marginBottom: `${12 * sp}px`,
        }}
      >
        {showPhoto && basics.photoUrl && photoPosition !== 'right' && (
          <div style={{ width: '28mm', height: '28mm', borderRadius: starterRadius, overflow: 'hidden', border: `2.5px solid ${primaryColor}`, flexShrink: 0, backgroundColor: '#ffffff' }}>
            <img src={basics.photoUrl} alt={basics.fullName || 'Photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        )}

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
            <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', justifyContent: photoPosition === 'center' ? 'center' : 'flex-start', gap: '4px 12px', fontSize: `${basePt - 0.8}pt`, color: '#475569' }}>
              {contactItems.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </div>
          )}
        </div>

        {showPhoto && basics.photoUrl && photoPosition === 'right' && (
          <div style={{ width: '28mm', height: '28mm', borderRadius: starterRadius, overflow: 'hidden', border: `2.5px solid ${primaryColor}`, flexShrink: 0, backgroundColor: '#ffffff' }}>
            <img src={basics.photoUrl} alt={basics.fullName || 'Photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        )}
      </div>

      {basics.summary && (
        <div style={{ marginBottom: `${9 * sp}px` }}>
          <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 700, color: primaryColor, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            About Me
          </div>
          <p style={{ margin: 0, fontSize: `${basePt - 0.3}pt`, lineHeight: 1.5, color: '#334155' }}>
            {basics.summary}
          </p>
        </div>
      )}

      {visibleSections.map((sec) => (
        <div key={sec.id} style={{ marginTop: `${10 * sp}px` }}>
          <div style={{ fontSize: `${basePt + 0.5}pt`, fontWeight: 700, color: primaryColor, borderBottom: `1.5px solid ${hexToRgba(primaryColor, 0.25)}`, paddingBottom: '2px', marginBottom: `${6 * sp}px`, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {sec.title}
          </div>
          {renderStandardSectionItems(sec, primaryColor, basePt, sp, { skillStyle: 'pills' })}
        </div>
      ))}
    </div>
  );
};

