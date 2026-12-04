import React from 'react';
import { formatDateRange, formatSingleDate } from '@/lib/renderer/styles';

export function hexToRgba(hex: string, alpha: number): string {
  let c = (hex || '#2563EB').replace('#', '');
  if (c.length === 3) {
    c = c
      .split('')
      .map((char) => char + char)
      .join('');
  }
  const num = parseInt(c, 16);
  if (Number.isNaN(num)) return `rgba(37, 99, 235, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getPhotoRadius(shape?: string, fallback = '8px'): string {
  if (shape === 'circle') return '50%';
  if (shape === 'square') return '0px';
  if (shape === 'rounded') return '10px';
  return fallback;
}

export function splitLines(text?: string | null): string[] {
  if (!text || !text.trim()) return [];
  return text
    .split('\n')
    .map((l) => l.trim().replace(/^[•\-❖▪▸]\s*/, ''))
    .filter(Boolean);
}

export function getCandidateHeadline(basics: any): string {
  return (basics?.headline || basics?.title || '').trim();
}

export function getVisibleSections(sections?: any[]): any[] {
  return (sections || []).filter(
    (s: any) => s && s.visible !== false && Array.isArray(s.items) && s.items.length > 0
  );
}

export function renderStandardSectionItems(
  section: any,
  primaryColor: string,
  basePt: number,
  sp: number,
  options?: {
    skillStyle?: 'pills' | 'inline' | 'grid';
    bulletChar?: string;
    darkText?: boolean;
    showSkillLevels?: boolean;
  }
) {
  const textColor = options?.darkText ? '#e2e8f0' : '#334155';
  const headingColor = options?.darkText ? '#ffffff' : '#0f172a';
  const mutedColor = options?.darkText ? '#94a3b8' : '#64748b';
  const bulletChar = options?.bulletChar || '•';
  const showLevels = options?.showSkillLevels !== false;
  const displayStyle = (section?.displayStyle || 'auto') as string;
  const itemPt = `${(basePt - 0.5).toFixed(1)}pt`;
  const subPt = `${(basePt - 1).toFixed(1)}pt`;

  if (section.type === 'experience') {
    const asParagraph = displayStyle === 'paragraph';
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: `${7 * sp}px` }}>
        {section.items.map((item: any, idx: number) => {
          const dateRange = formatDateRange(item.startDate, item.endDate, item.current);
          const lines = splitLines(item.description);
          return (
            <div key={idx}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' }}>
                <div style={{ flex: 1, minWidth: 0, fontSize: `${basePt}pt`, fontWeight: 700, color: headingColor }}>
                  {item.role || item.title}
                  {item.company && (
                    <span style={{ fontWeight: 600, color: primaryColor }}> — {item.company}</span>
                  )}
                </div>
                {dateRange && (
                  <span style={{ flexShrink: 0, fontSize: subPt, color: mutedColor, whiteSpace: 'nowrap', fontStyle: 'italic' }}>
                    {dateRange}
                  </span>
                )}
              </div>
              {item.location && (
                <div style={{ fontSize: subPt, color: mutedColor, marginBottom: '2px' }}>{item.location}</div>
              )}
              {lines.length > 0 && (
                asParagraph ? (
                  <div data-cv-body="true" style={{ fontSize: itemPt, color: textColor, lineHeight: 1.4, marginTop: '2px' }}>
                    {lines.join(' ')}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '2px' }}>
                    {lines.map((line, lIdx) => (
                      <div key={lIdx} data-cv-body="true" style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: itemPt, color: textColor, lineHeight: 1.38 }}>
                        <span style={{ color: primaryColor, fontWeight: 700, flexShrink: 0 }}>{bulletChar}</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (section.type === 'education') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: `${6 * sp}px` }}>
        {section.items.map((item: any, idx: number) => {
          const dateRange = formatDateRange(item.startDate, item.endDate, item.current);
          const degreeLine = [item.degree, item.field].filter(Boolean).join(' in ') || item.field || '';
          const lines = splitLines(item.description);
          return (
            <div key={idx}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' }}>
                <div style={{ flex: 1, minWidth: 0, fontSize: `${basePt}pt`, fontWeight: 700, color: headingColor }}>
                  {degreeLine}
                </div>
                {dateRange && (
                  <span style={{ flexShrink: 0, fontSize: subPt, color: mutedColor, whiteSpace: 'nowrap', fontStyle: 'italic' }}>
                    {dateRange}
                  </span>
                )}
              </div>
              {item.institution && (
                <div style={{ fontSize: itemPt, color: textColor }}>
                  {item.institution}
                  {item.location ? ` · ${item.location}` : ''}
                </div>
              )}
              {lines.length > 0 && (
                displayStyle === 'bullets' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5px', marginTop: '2px' }}>
                    {lines.map((l, lIdx) => (
                      <div key={lIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '5px', fontSize: subPt, color: mutedColor }}>
                        <span style={{ color: primaryColor }}>{bulletChar}</span>
                        <span>{l}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: subPt, color: mutedColor, marginTop: '1px', whiteSpace: 'pre-line' }}>
                    {item.description}
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (section.type === 'skills') {
    const hasDescriptions = section.items.some((s: any) => typeof s !== 'string' && Boolean(s?.description?.trim()));
    const forceDetailed =
      displayStyle === 'detailed' ||
      displayStyle === 'bullets' ||
      displayStyle === 'paragraph' ||
      (displayStyle === 'auto' && hasDescriptions);

    if (forceDetailed) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${3 * sp}px`, fontSize: itemPt, color: textColor, lineHeight: 1.4 }}>
          {section.items.map((skill: any, idx: number) => {
            const name = typeof skill === 'string' ? skill : skill.name;
            const desc = typeof skill === 'string' ? '' : (skill.description || '').trim();
            const levelText = showLevels && skill?.level ? ` (${skill.level})` : '';
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                <span style={{ color: primaryColor, fontWeight: 700, flexShrink: 0 }}>{bulletChar}</span>
                <span>
                  <strong style={{ color: headingColor }}>{name}</strong>
                  {levelText && <span style={{ color: mutedColor, fontSize: subPt }}>{levelText}</span>}
                  {desc ? <span>: {desc}</span> : null}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    if (displayStyle === 'tags' || options?.skillStyle === 'pills') {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 6px' }}>
          {section.items.map((skill: any, idx: number) => {
            const name = typeof skill === 'string' ? skill : skill.name;
            const levelText = showLevels && skill?.level ? ` · ${skill.level}` : '';
            return (
              <span
                key={idx}
                style={{
                  fontSize: subPt,
                  fontWeight: 600,
                  padding: '2px 7px',
                  borderRadius: '4px',
                  backgroundColor: options?.darkText ? 'rgba(255,255,255,0.12)' : hexToRgba(primaryColor, 0.08),
                  color: options?.darkText ? '#ffffff' : '#1e293b',
                  border: `1px solid ${options?.darkText ? 'rgba(255,255,255,0.2)' : hexToRgba(primaryColor, 0.22)}`,
                }}
              >
                {name}
                {levelText}
              </span>
            );
          })}
        </div>
      );
    }

    if (options?.skillStyle === 'grid') {
      return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '3px 14px', fontSize: itemPt, color: textColor }}>
          {section.items.map((skill: any, idx: number) => {
            const name = typeof skill === 'string' ? skill : skill.name;
            const levelText = showLevels && skill?.level ? ` (${skill.level})` : '';
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: primaryColor, fontWeight: 700 }}>{bulletChar}</span>
                <span>
                  <strong style={{ color: headingColor }}>{name}</strong>
                  {levelText}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div style={{ fontSize: itemPt, color: textColor, lineHeight: 1.5 }}>
        {section.items.map((skill: any, idx: number) => {
          const name = typeof skill === 'string' ? skill : skill.name;
          const levelText = showLevels && skill?.level ? ` (${skill.level})` : '';
          return (
            <span key={idx}>
              <strong style={{ color: headingColor }}>{name}</strong>
              {levelText}
              {idx < section.items.length - 1 ? '  ·  ' : ''}
            </span>
          );
        })}
      </div>
    );
  }

  if (section.type === 'projects') {
    if (displayStyle === 'tags') {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 6px' }}>
          {section.items.map((item: any, idx: number) => (
            <span
              key={idx}
              style={{
                fontSize: subPt,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: '4px',
                backgroundColor: options?.darkText ? 'rgba(255,255,255,0.12)' : hexToRgba(primaryColor, 0.08),
                color: options?.darkText ? '#ffffff' : '#1e293b',
                border: `1px solid ${options?.darkText ? 'rgba(255,255,255,0.2)' : hexToRgba(primaryColor, 0.22)}`,
              }}
            >
              {item.name || item.title}
            </span>
          ))}
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: `${5 * sp}px` }}>
        {section.items.map((item: any, idx: number) => {
          const dateRange = formatDateRange(item.startDate, item.endDate);
          const lines = splitLines(item.description);
          const useBullets =
            displayStyle === 'bullets' ||
            (displayStyle === 'auto' && (lines.length > 1 || /^[•\-❖▪▸]/.test((item.description || '').trim())));
          return (
            <div key={idx}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                <div style={{ fontSize: itemPt, fontWeight: 700, color: headingColor }}>
                  {bulletChar} {item.name || item.title}
                  {item.url && (
                    <span style={{ fontWeight: 400, color: primaryColor, fontSize: subPt, marginLeft: '6px' }}>
                      ({item.url.replace(/^https?:\/\/(www\.)?/, '')})
                    </span>
                  )}
                </div>
                {dateRange && (
                  <span style={{ fontSize: subPt, color: mutedColor, whiteSpace: 'nowrap' }}>{dateRange}</span>
                )}
              </div>
              {lines.length > 0 && (
                useBullets ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingLeft: '10px', marginTop: '2px' }}>
                    {lines.map((line, lIdx) => (
                      <div key={lIdx} data-cv-body="true" style={{ display: 'flex', alignItems: 'flex-start', gap: '5px', fontSize: itemPt, color: textColor, lineHeight: 1.35 }}>
                        <span style={{ color: primaryColor, fontWeight: 700, flexShrink: 0 }}>{bulletChar}</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div data-cv-body="true" style={{ fontSize: itemPt, color: textColor, paddingLeft: '10px', lineHeight: 1.35, whiteSpace: 'pre-line' }}>
                    {lines.join(' ')}
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (section.type === 'certifications' || section.type === 'awards') {
    if (displayStyle === 'tags') {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 6px' }}>
          {section.items.map((item: any, idx: number) => (
            <span
              key={idx}
              style={{
                fontSize: subPt,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: '4px',
                backgroundColor: options?.darkText ? 'rgba(255,255,255,0.12)' : hexToRgba(primaryColor, 0.08),
                color: options?.darkText ? '#ffffff' : '#1e293b',
                border: `1px solid ${options?.darkText ? 'rgba(255,255,255,0.2)' : hexToRgba(primaryColor, 0.22)}`,
              }}
            >
              {item.name || item.title}
              {item.date ? ` (${formatSingleDate(item.date)})` : ''}
            </span>
          ))}
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: `${3.5 * sp}px` }}>
        {section.items.map((item: any, idx: number) => {
          const lines = splitLines(item.description);
          return (
            <div key={idx} data-cv-body="true" style={{ fontSize: itemPt, color: textColor, lineHeight: 1.38 }}>
              <div>
                <span style={{ color: primaryColor, marginRight: '5px' }}>{bulletChar}</span>
                <strong style={{ color: headingColor }}>{item.name || item.title}</strong>
                {item.issuer ? ` — ${item.issuer}` : ''}
                {item.date ? ` (${formatSingleDate(item.date)})` : ''}
                {lines.length === 1 && displayStyle !== 'bullets' ? `: ${lines[0]}` : ''}
              </div>
              {(lines.length > 1 || (displayStyle === 'bullets' && lines.length > 0)) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5px', paddingLeft: '12px', marginTop: '1.5px' }}>
                  {lines.map((l, lIdx) => (
                    <div key={lIdx} style={{ display: 'flex', gap: '5px', fontSize: subPt, color: mutedColor }}>
                      <span style={{ color: primaryColor }}>{bulletChar}</span>
                      <span>{l}</span>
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

  if (section.type === 'languages') {
    if (displayStyle === 'bullets' || displayStyle === 'detailed') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${2.5 * sp}px`, fontSize: itemPt, color: textColor }}>
          {section.items.map((item: any, idx: number) => {
            const level = item.proficiency || item.level || '';
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: primaryColor, fontWeight: 700 }}>{bulletChar}</span>
                <span>
                  <strong style={{ color: headingColor }}>{item.name || item.language}</strong>
                  {level ? ` — ${level}` : ''}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div style={{ fontSize: itemPt, color: textColor, lineHeight: 1.5 }}>
        {section.items.map((item: any, idx: number) => {
          const level = item.proficiency || item.level || '';
          return (
            <span key={idx}>
              <strong style={{ color: headingColor }}>{item.name || item.language}</strong>
              {level ? ` (${level})` : ''}
              {idx < section.items.length - 1 ? '  ·  ' : ''}
            </span>
          );
        })}
      </div>
    );
  }

  if (section.type === 'references') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px 14px', fontSize: itemPt, color: textColor }}>
        {section.items.map((ref: any, idx: number) => (
          <div key={idx}>
            <div style={{ fontWeight: 700, color: headingColor }}>{ref.name}</div>
            {(ref.relationship || ref.company) && (
              <div style={{ fontSize: subPt, color: mutedColor }}>
                {[ref.relationship, ref.company].filter(Boolean).join(' · ')}
              </div>
            )}
            {(ref.email || ref.phone) && (
              <div style={{ fontSize: subPt, color: textColor }}>
                {[ref.email, ref.phone].filter(Boolean).join(' | ')}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // Strengths, Interests, Custom
  if (displayStyle === 'tags') {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 6px' }}>
        {section.items.map((item: any, idx: number) => {
          const title = item.title || item.name || '';
          return (
            <span
              key={idx}
              style={{
                fontSize: subPt,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: '4px',
                backgroundColor: options?.darkText ? 'rgba(255,255,255,0.12)' : hexToRgba(primaryColor, 0.08),
                color: options?.darkText ? '#ffffff' : '#1e293b',
                border: `1px solid ${options?.darkText ? 'rgba(255,255,255,0.2)' : hexToRgba(primaryColor, 0.22)}`,
              }}
            >
              {title}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${3.5 * sp}px` }}>
      {section.items.map((item: any, idx: number) => {
        const title = item.title || item.name || '';
        const lines = splitLines(item.description);
        const showSubBullets =
          lines.length > 1 || (displayStyle === 'bullets' && lines.length > 0 && Boolean(title));
        return (
          <div key={idx} data-cv-body="true" style={{ fontSize: itemPt, color: textColor, lineHeight: 1.38 }}>
            <div>
              <span style={{ color: primaryColor, marginRight: '5px' }}>{bulletChar}</span>
              {title && <strong style={{ color: headingColor }}>{title}</strong>}
              {!showSubBullets && lines.length > 0 && (
                <span>{title ? `: ${lines.join(' ')}` : lines.join(' ')}</span>
              )}
            </div>
            {showSubBullets && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingLeft: '12px', marginTop: '2px' }}>
                {lines.map((l, lIdx) => (
                  <div key={lIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '5px', fontSize: itemPt, color: textColor }}>
                    <span style={{ color: primaryColor, fontWeight: 700, flexShrink: 0 }}>{bulletChar}</span>
                    <span>{l}</span>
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

