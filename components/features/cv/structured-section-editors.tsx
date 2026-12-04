'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Copy,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { DescriptionInput } from './description-input';
import { SectionDisplayBar } from './section-display-bar';
import type { SectionDisplayStyle } from '@/lib/cv/schema';
import {
  PRESET_DOMAINS,
  DOMAIN_STRENGTHS_PRESETS,
  CUSTOM_SECTION_SUGGESTIONS,
  detectDomainFromHeadline,
  type PresetDomainKey,
} from '@/lib/cv/section-presets';

function ItemCardToolbar({
  title,
  subtitle,
  isOpen,
  onToggle,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
}: {
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onToggle: () => void;
  index: number;
  total: number;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDuplicate?: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-50/80 dark:bg-slate-900/60">
      <button
        type="button"
        onClick={onToggle}
        className="flex-1 flex items-center gap-2 text-left min-w-0"
      >
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
            {title}
          </div>
          {subtitle && !isOpen && (
            <div className="text-[11px] text-slate-500 truncate">{subtitle}</div>
          )}
        </div>
      </button>
      <div className="flex items-center gap-0.5 shrink-0">
        {onMoveUp && (
          <button
            type="button"
            disabled={index === 0}
            onClick={onMoveUp}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25"
            title="Move up"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        )}
        {onMoveDown && (
          <button
            type="button"
            disabled={index === total - 1}
            onClick={onMoveDown}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25"
            title="Move down"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        )}
        {onDuplicate && (
          <button
            type="button"
            onClick={onDuplicate}
            className="p-1.5 text-slate-400 hover:text-primary-600"
            title="Duplicate"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={onDelete}
          className="p-1.5 text-slate-400 hover:text-rose-500"
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function moveArrayItem<T>(arr: T[], idx: number, dir: 'up' | 'down'): T[] {
  const target = dir === 'up' ? idx - 1 : idx + 1;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  [copy[idx], copy[target]] = [copy[target], copy[idx]];
  return copy;
}

function duplicateArrayItem<T>(arr: T[], idx: number): T[] {
  const copy = [...arr];
  copy.splice(idx + 1, 0, JSON.parse(JSON.stringify(arr[idx])));
  return copy;
}

// ---------------------------------------------------------------------------
// EXPERIENCE EDITOR
// ---------------------------------------------------------------------------
export function ExperienceSectionEditor({
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
  onOpenAiBullets,
  onOpenBulletLibrary,
}: {
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
  onOpenAiBullets?: (idx: number) => void;
  onOpenBulletLibrary?: (idx: number) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(items.length <= 1 ? 0 : null);

  const addItem = () => {
    const next = [
      ...items,
      { company: '', role: '', startDate: '', endDate: '', current: false, location: '', description: '' },
    ];
    onChange(next);
    setOpenIdx(next.length - 1);
  };

  return (
    <div className="space-y-3">
      {onDisplayStyleChange && (
        <SectionDisplayBar sectionType="experience" value={displayStyle} onChange={onDisplayStyleChange} />
      )}

      {items.map((exp, idx) => {
        const isOpen = openIdx === idx || (!exp.role && !exp.company);
        const title = exp.role || exp.company ? `${exp.role || 'Role'}${exp.company ? ` — ${exp.company}` : ''}` : `Position #${idx + 1}`;
        const sub = [exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ');

        return (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden">
            <ItemCardToolbar
              title={title}
              subtitle={sub}
              isOpen={isOpen}
              onToggle={() => setOpenIdx(isOpen ? null : idx)}
              index={idx}
              total={items.length}
              onMoveUp={() => onChange(moveArrayItem(items, idx, 'up'))}
              onMoveDown={() => onChange(moveArrayItem(items, idx, 'down'))}
              onDuplicate={() => onChange(duplicateArrayItem(items, idx))}
              onDelete={() => onChange(items.filter((_, i) => i !== idx))}
            />
            {isOpen && (
              <div className="p-3.5 sm:p-4 space-y-3 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Job Title / Role *"
                    placeholder="e.g. Operations Manager"
                    value={exp.role || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], role: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Company / Employer *"
                    placeholder="e.g. Acme Corp"
                    value={exp.company || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], company: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Start Date *"
                    placeholder="e.g. Jan 2022"
                    value={exp.startDate || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], startDate: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="End Date"
                    placeholder={exp.current ? 'Present' : 'e.g. Dec 2025'}
                    disabled={Boolean(exp.current)}
                    value={exp.current ? '' : exp.endDate || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], endDate: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Location (Optional)"
                    placeholder="City, Country or Remote"
                    value={exp.location || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], location: e.target.value };
                      onChange(next);
                    }}
                    className="sm:col-span-2"
                  />
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(exp.current)}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = {
                        ...next[idx],
                        current: e.target.checked,
                        endDate: e.target.checked ? null : next[idx].endDate,
                      };
                      onChange(next);
                    }}
                    className="rounded text-primary-600 focus:ring-primary-500 h-4 w-4"
                  />
                  I currently work here
                </label>

                <DescriptionInput
                  label="Responsibilities & Achievements"
                  value={exp.description || ''}
                  onChange={(val) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], description: val };
                    onChange(next);
                  }}
                  forcedMode={displayStyle === 'paragraph' ? 'paragraph' : 'bullets'}
                  hideModeToggle={Boolean(onDisplayStyleChange)}
                  actionSlot={
                    <div className="flex items-center gap-1.5">
                      {onOpenBulletLibrary && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenBulletLibrary(idx)}
                          leftIcon={<BookOpen className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />}
                          className="text-xs h-7 px-2.5"
                        >
                          Library
                        </Button>
                      )}
                      {onOpenAiBullets && (
                        <Button
                          type="button"
                          variant="ai"
                          size="sm"
                          onClick={() => onOpenAiBullets(idx)}
                          leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                          className="text-xs h-7 px-2.5"
                        >
                          AI Polish
                        </Button>
                      )}
                    </div>
                  }
                />
              </div>
            )}
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" fullWidth onClick={addItem} leftIcon={<Plus className="h-4 w-4" />}>
        Add Work Experience
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// EDUCATION EDITOR
// ---------------------------------------------------------------------------
export function EducationSectionEditor({
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
}: {
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(items.length <= 1 ? 0 : null);

  const addItem = () => {
    const next = [
      ...items,
      { institution: '', degree: '', field: '', startDate: '', endDate: '', current: false, location: '', description: '' },
    ];
    onChange(next);
    setOpenIdx(next.length - 1);
  };

  return (
    <div className="space-y-3">
      {onDisplayStyleChange && (
        <SectionDisplayBar sectionType="education" value={displayStyle} onChange={onDisplayStyleChange} />
      )}

      {items.map((edu, idx) => {
        const isOpen = openIdx === idx || (!edu.degree && !edu.institution);
        const title = edu.degree || edu.institution ? `${edu.degree || 'Degree'}${edu.institution ? ` — ${edu.institution}` : ''}` : `Education #${idx + 1}`;
        const sub = [edu.field, [edu.startDate, edu.endDate].filter(Boolean).join('–')].filter(Boolean).join(' · ');

        return (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden">
            <ItemCardToolbar
              title={title}
              subtitle={sub}
              isOpen={isOpen}
              onToggle={() => setOpenIdx(isOpen ? null : idx)}
              index={idx}
              total={items.length}
              onMoveUp={() => onChange(moveArrayItem(items, idx, 'up'))}
              onMoveDown={() => onChange(moveArrayItem(items, idx, 'down'))}
              onDuplicate={() => onChange(duplicateArrayItem(items, idx))}
              onDelete={() => onChange(items.filter((_, i) => i !== idx))}
            />
            {isOpen && (
              <div className="p-3.5 sm:p-4 space-y-3 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="School / University *"
                    placeholder="e.g. University of Toronto"
                    value={edu.institution || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], institution: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Degree / Diploma *"
                    placeholder="e.g. Bachelor of Science"
                    value={edu.degree || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], degree: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Field of Study"
                    placeholder="e.g. Nursing / Computer Science"
                    value={edu.field || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], field: e.target.value };
                      onChange(next);
                    }}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Start Year *"
                      placeholder="2019"
                      value={edu.startDate || ''}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], startDate: e.target.value };
                        onChange(next);
                      }}
                    />
                    <Input
                      label="End / Grad Year"
                      placeholder={edu.current ? 'Present' : '2023'}
                      disabled={Boolean(edu.current)}
                      value={edu.current ? '' : edu.endDate || ''}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], endDate: e.target.value };
                        onChange(next);
                      }}
                    />
                  </div>
                </div>
                <DescriptionInput
                  label="Honors, GPA, Coursework (Optional)"
                  value={edu.description || ''}
                  onChange={(val) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], description: val };
                    onChange(next);
                  }}
                  forcedMode={displayStyle === 'bullets' ? 'bullets' : 'paragraph'}
                  hideModeToggle={Boolean(onDisplayStyleChange)}
                  placeholderBullets="e.g. Dean's List 2022–2023"
                  placeholderParagraph="GPA 3.85/4.0, Magna Cum Laude, Relevant Coursework..."
                />
              </div>
            )}
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" fullWidth onClick={addItem} leftIcon={<Plus className="h-4 w-4" />}>
        Add Education
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PROJECTS EDITOR (Full Fields + Dual-Mode Description + AI Polish)
// ---------------------------------------------------------------------------
export function ProjectsSectionEditor({
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
  onOpenAiProjectBullets,
}: {
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
  onOpenAiProjectBullets?: (idx: number) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(items.length <= 1 ? 0 : null);

  const addItem = () => {
    const next = [...items, { name: '', url: '', startDate: '', endDate: '', description: '' }];
    onChange(next);
    setOpenIdx(next.length - 1);
  };

  return (
    <div className="space-y-3">
      {onDisplayStyleChange && (
        <SectionDisplayBar sectionType="projects" value={displayStyle} onChange={onDisplayStyleChange} />
      )}

      {items.map((proj, idx) => {
        const isOpen = openIdx === idx || !proj.name;
        return (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden">
            <ItemCardToolbar
              title={proj.name || `Project #${idx + 1}`}
              subtitle={proj.url || [proj.startDate, proj.endDate].filter(Boolean).join('–')}
              isOpen={isOpen}
              onToggle={() => setOpenIdx(isOpen ? null : idx)}
              index={idx}
              total={items.length}
              onMoveUp={() => onChange(moveArrayItem(items, idx, 'up'))}
              onMoveDown={() => onChange(moveArrayItem(items, idx, 'down'))}
              onDuplicate={() => onChange(duplicateArrayItem(items, idx))}
              onDelete={() => onChange(items.filter((_, i) => i !== idx))}
            />
            {isOpen && (
              <div className="p-3.5 space-y-3 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Input
                    label="Project Name *"
                    placeholder="e.g. Inventory Forecasting Tool"
                    value={proj.name || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], name: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Project URL / Link (Optional)"
                    placeholder="https://github.com/..."
                    value={proj.url || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], url: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Start Date (Optional)"
                    placeholder="e.g. Mar 2024"
                    value={proj.startDate || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], startDate: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="End Date (Optional)"
                    placeholder="e.g. Jun 2024"
                    value={proj.endDate || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], endDate: e.target.value };
                      onChange(next);
                    }}
                  />
                </div>
                <DescriptionInput
                  label="Project Highlights & Outcome"
                  value={proj.description || ''}
                  onChange={(val) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], description: val };
                    onChange(next);
                  }}
                  forcedMode={displayStyle === 'paragraph' || displayStyle === 'tags' ? 'paragraph' : 'bullets'}
                  hideModeToggle={Boolean(onDisplayStyleChange)}
                  placeholderBullets="Built automated reporting cutting manual work by 40%"
                  placeholderParagraph="Overview of goals, tools used, and measurable outcome..."
                  actionSlot={
                    onOpenAiProjectBullets && (
                      <Button
                        type="button"
                        variant="ai"
                        size="sm"
                        onClick={() => onOpenAiProjectBullets(idx)}
                        leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                        className="text-xs h-7 px-2.5"
                      >
                        AI Polish
                      </Button>
                    )
                  }
                />
              </div>
            )}
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" fullWidth onClick={addItem} leftIcon={<Plus className="h-4 w-4" />}>
        Add Project
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CERTIFICATIONS & AWARDS EDITOR
// ---------------------------------------------------------------------------
export function CredentialsSectionEditor({
  type,
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
}: {
  type: 'certifications' | 'awards';
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
}) {
  const isAward = type === 'awards';
  const [openIdx, setOpenIdx] = useState<number | null>(items.length <= 1 ? 0 : null);

  const addItem = () => {
    const next = [
      ...items,
      isAward
        ? { title: '', issuer: '', date: '', description: '' }
        : { name: '', issuer: '', date: '', url: '', description: '' },
    ];
    onChange(next);
    setOpenIdx(next.length - 1);
  };

  return (
    <div className="space-y-3">
      {onDisplayStyleChange && (
        <SectionDisplayBar sectionType={type} value={displayStyle} onChange={onDisplayStyleChange} />
      )}

      {items.map((item, idx) => {
        const titleVal = isAward ? item.title : item.name;
        const isOpen = openIdx === idx || !titleVal;
        return (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden">
            <ItemCardToolbar
              title={titleVal || `${isAward ? 'Award' : 'Certification'} #${idx + 1}`}
              subtitle={[item.issuer, item.date].filter(Boolean).join(' · ')}
              isOpen={isOpen}
              onToggle={() => setOpenIdx(isOpen ? null : idx)}
              index={idx}
              total={items.length}
              onMoveUp={() => onChange(moveArrayItem(items, idx, 'up'))}
              onMoveDown={() => onChange(moveArrayItem(items, idx, 'down'))}
              onDuplicate={() => onChange(duplicateArrayItem(items, idx))}
              onDelete={() => onChange(items.filter((_, i) => i !== idx))}
            />
            {isOpen && (
              <div className="p-3.5 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Input
                    label={isAward ? 'Award / Honor Title *' : 'Certification Name *'}
                    placeholder={isAward ? 'e.g. Employee of the Year' : 'e.g. PMP / AWS Solutions Architect'}
                    value={titleVal || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = {
                        ...next[idx],
                        [isAward ? 'title' : 'name']: e.target.value,
                      };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Issuing Organization"
                    placeholder="e.g. PMI / Google / Red Cross"
                    value={item.issuer || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], issuer: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Date Earned"
                    placeholder="e.g. May 2024"
                    value={item.date || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], date: e.target.value };
                      onChange(next);
                    }}
                  />
                  {!isAward && (
                    <Input
                      label="Credential URL (Optional)"
                      placeholder="https://..."
                      value={item.url || ''}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], url: e.target.value };
                        onChange(next);
                      }}
                    />
                  )}
                </div>
                <DescriptionInput
                  label="Note / Distinction (Optional)"
                  value={item.description || ''}
                  onChange={(val) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], description: val };
                    onChange(next);
                  }}
                  forcedMode={displayStyle === 'bullets' ? 'bullets' : 'paragraph'}
                  hideModeToggle={Boolean(onDisplayStyleChange)}
                  placeholderParagraph="Brief detail or score/distinction..."
                />
              </div>
            )}
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" fullWidth onClick={addItem} leftIcon={<Plus className="h-4 w-4" />}>
        {isAward ? 'Add Award' : 'Add Certification'}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LANGUAGES EDITOR
// ---------------------------------------------------------------------------
export function LanguagesSectionEditor({
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
}: {
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
}) {
  return (
    <div className="space-y-3">
      {onDisplayStyleChange && (
        <SectionDisplayBar sectionType="languages" value={displayStyle} onChange={onDisplayStyleChange} />
      )}

      {items.map((lang, idx) => (
        <div
          key={idx}
          className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40"
        >
          <div className="flex-1">
            <Input
              placeholder="Language (e.g. English, Arabic, Spanish)"
              value={lang.name || ''}
              onChange={(e) => {
                const next = [...items];
                next[idx] = { ...next[idx], name: e.target.value };
                onChange(next);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={lang.proficiency || 'fluent'}
              onChange={(e) => {
                const next = [...items];
                next[idx] = { ...next[idx], proficiency: e.target.value };
                onChange(next);
              }}
              className="flex-1 sm:w-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
            >
              <option value="native">Native</option>
              <option value="fluent">Fluent</option>
              <option value="conversational">Conversational</option>
              <option value="basic">Basic</option>
            </select>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              className="p-2 text-slate-400 hover:text-rose-500"
              title="Remove language"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        fullWidth
        onClick={() => onChange([...items, { name: '', proficiency: 'fluent' }])}
        leftIcon={<Plus className="h-4 w-4" />}
      >
        Add Language
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// STRENGTHS & CUSTOM SECTIONS EDITOR (Title + Description / Bullets / Tags)
// ---------------------------------------------------------------------------
export function StrengthsSectionEditor({
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
  headline,
  onOpenAiModal,
}: {
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
  headline?: string | null;
  onOpenAiModal?: () => void;
}) {
  const [presetDomain, setPresetDomain] = useState<PresetDomainKey>(() =>
    detectDomainFromHeadline(headline)
  );
  const [openIdx, setOpenIdx] = useState<number | null>(items.length <= 1 ? 0 : null);

  return (
    <div className="space-y-3">
      {onDisplayStyleChange && (
        <SectionDisplayBar
          sectionType="strengths"
          value={displayStyle}
          onChange={onDisplayStyleChange}
          extraRight={
            onOpenAiModal && (
              <Button
                type="button"
                variant="ai"
                size="sm"
                onClick={onOpenAiModal}
                leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                className="h-7 text-xs px-2.5"
              >
                AI Strengths
              </Button>
            )
          }
        />
      )}

      {/* Role-Aware Preset Strengths */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Quick-Add Highlights
          </span>
          <div className="flex flex-wrap gap-1">
            {PRESET_DOMAINS.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setPresetDomain(d.key)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                  presetDomain === d.key
                    ? 'bg-slate-900 dark:bg-primary-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DOMAIN_STRENGTHS_PRESETS[presetDomain].map((preset, idx) => {
            const exists = items.some((s) => s.title?.toLowerCase() === preset.title.toLowerCase());
            return (
              <button
                key={idx}
                type="button"
                disabled={exists}
                onClick={() => {
                  if (!exists) onChange([...items, { ...preset }]);
                }}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                  exists
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 opacity-75'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-primary-500 hover:text-primary-600'
                }`}
              >
                {exists ? '✓ ' : '+ '}
                {preset.title}
              </button>
            );
          })}
        </div>
      </div>

      {items.map((item, idx) => {
        const isOpen = openIdx === idx || !item.title;
        return (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden">
            <ItemCardToolbar
              title={item.title || `Strength #${idx + 1}`}
              subtitle={item.description}
              isOpen={isOpen}
              onToggle={() => setOpenIdx(isOpen ? null : idx)}
              index={idx}
              total={items.length}
              onMoveUp={() => onChange(moveArrayItem(items, idx, 'up'))}
              onMoveDown={() => onChange(moveArrayItem(items, idx, 'down'))}
              onDuplicate={() => onChange(duplicateArrayItem(items, idx))}
              onDelete={() => onChange(items.filter((_, i) => i !== idx))}
            />
            {isOpen && (
              <div className="p-3.5 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
                <Input
                  label="Strength Title *"
                  placeholder="e.g. Cross-Functional Leadership"
                  value={item.title || ''}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], title: e.target.value };
                    onChange(next);
                  }}
                />
                <DescriptionInput
                  label="Impact / Context (Optional)"
                  value={item.description || ''}
                  onChange={(val) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], description: val };
                    onChange(next);
                  }}
                  forcedMode={displayStyle === 'bullets' ? 'bullets' : 'paragraph'}
                  hideModeToggle={Boolean(onDisplayStyleChange)}
                  placeholderParagraph="Brief sentence explaining how you demonstrate this strength..."
                />
              </div>
            )}
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        size="sm"
        fullWidth
        onClick={() => {
          const next = [...items, { title: '', description: '' }];
          onChange(next);
          setOpenIdx(next.length - 1);
        }}
        leftIcon={<Plus className="h-4 w-4" />}
      >
        Add Strength
      </Button>
    </div>
  );
}

export function CustomSectionEditor({
  title,
  onTitleChange,
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
}: {
  title: string;
  onTitleChange?: (nextTitle: string) => void;
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(items.length <= 1 ? 0 : null);

  return (
    <div className="space-y-3">
      {onTitleChange && (
        <div className="space-y-2">
          <Input
            label="Custom Section Title *"
            placeholder="e.g. Volunteering, Publications, Speaking"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
          />
          <div className="flex flex-wrap gap-1.5">
            {CUSTOM_SECTION_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onTitleChange(s)}
                className="text-[11px] px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-primary-500 hover:text-primary-600"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {onDisplayStyleChange && (
        <SectionDisplayBar sectionType="custom" value={displayStyle} onChange={onDisplayStyleChange} />
      )}

      {items.map((item, idx) => {
        const isOpen = openIdx === idx || !item.title;
        return (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden">
            <ItemCardToolbar
              title={item.title || item.name || `Item #${idx + 1}`}
              subtitle={item.description}
              isOpen={isOpen}
              onToggle={() => setOpenIdx(isOpen ? null : idx)}
              index={idx}
              total={items.length}
              onMoveUp={() => onChange(moveArrayItem(items, idx, 'up'))}
              onMoveDown={() => onChange(moveArrayItem(items, idx, 'down'))}
              onDuplicate={() => onChange(duplicateArrayItem(items, idx))}
              onDelete={() => onChange(items.filter((_, i) => i !== idx))}
            />
            {isOpen && (
              <div className="p-3.5 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
                <Input
                  label="Entry Title / Heading *"
                  placeholder="e.g. Volunteer Coordinator — Food Bank (2023)"
                  value={item.title || item.name || ''}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], title: e.target.value };
                    onChange(next);
                  }}
                />
                <DescriptionInput
                  label="Details / Bullets (Optional)"
                  value={item.description || ''}
                  onChange={(val) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], description: val };
                    onChange(next);
                  }}
                  forcedMode={
                    displayStyle === 'bullets'
                      ? 'bullets'
                      : displayStyle === 'detailed' || displayStyle === 'tags'
                      ? 'paragraph'
                      : undefined
                  }
                  hideModeToggle={Boolean(onDisplayStyleChange)}
                  placeholderBullets="Add a bullet point..."
                  placeholderParagraph="Write a short description..."
                />
              </div>
            )}
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        size="sm"
        fullWidth
        onClick={() => {
          const next = [...items, { title: '', description: '' }];
          onChange(next);
          setOpenIdx(next.length - 1);
        }}
        leftIcon={<Plus className="h-4 w-4" />}
      >
        Add Entry
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// REFERENCES EDITOR
// ---------------------------------------------------------------------------
export function ReferencesSectionEditor({
  items,
  onChange,
}: {
  items: any[];
  onChange: (items: any[]) => void;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(items.length <= 1 ? 0 : null);

  return (
    <div className="space-y-3">
      {items.map((refItem, idx) => {
        const isOpen = openIdx === idx || !refItem.name;
        return (
          <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden">
            <ItemCardToolbar
              title={refItem.name || `Reference #${idx + 1}`}
              subtitle={[refItem.relationship, refItem.company].filter(Boolean).join(' · ')}
              isOpen={isOpen}
              onToggle={() => setOpenIdx(isOpen ? null : idx)}
              index={idx}
              total={items.length}
              onMoveUp={() => onChange(moveArrayItem(items, idx, 'up'))}
              onMoveDown={() => onChange(moveArrayItem(items, idx, 'down'))}
              onDuplicate={() => onChange(duplicateArrayItem(items, idx))}
              onDelete={() => onChange(items.filter((_, i) => i !== idx))}
            />
            {isOpen && (
              <div className="p-3.5 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Input
                    label="Full Name *"
                    placeholder="Dr. Sarah Jenkins"
                    value={refItem.name || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], name: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Relationship / Role"
                    placeholder="Direct Manager / Professor"
                    value={refItem.relationship || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], relationship: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Organization / Company"
                    placeholder="City Medical Center"
                    value={refItem.company || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], company: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Email"
                    type="email"
                    placeholder="sarah@example.com"
                    value={refItem.email || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], email: e.target.value };
                      onChange(next);
                    }}
                  />
                  <Input
                    label="Phone"
                    placeholder="+1 555 234 5678"
                    value={refItem.phone || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], phone: e.target.value };
                      onChange(next);
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        size="sm"
        fullWidth
        onClick={() => {
          const next = [...items, { name: '', relationship: '', company: '', email: '', phone: '' }];
          onChange(next);
          setOpenIdx(next.length - 1);
        }}
        leftIcon={<Plus className="h-4 w-4" />}
      >
        Add Reference
      </Button>
    </div>
  );
}

