'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Sparkles, ChevronDown, ChevronUp, Trash2, SlidersHorizontal, ArrowUp, ArrowDown } from 'lucide-react';
import { SectionDisplayBar } from './section-display-bar';
import type { SectionDisplayStyle } from '@/lib/cv/schema';
import {
  PRESET_DOMAINS,
  DOMAIN_SKILLS_PRESETS,
  DOMAIN_INTERESTS_PRESETS,
  detectDomainFromHeadline,
  parseMultiEntryInput,
  type PresetDomainKey,
} from '@/lib/cv/section-presets';

// ---------------------------------------------------------------------------
// SKILLS EDITOR (Supports: Tags, Name + Description, Bullet List, Levels Toggle)
// ---------------------------------------------------------------------------
interface SkillsEditorProps {
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
  showSkillLevels?: boolean;
  onToggleSkillLevels?: (show: boolean) => void;
  headline?: string | null;
  onOpenAiModal?: () => void;
}

export function SkillsSectionEditor({
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
  showSkillLevels = false,
  onToggleSkillLevels,
  headline,
  onOpenAiModal,
}: SkillsEditorProps) {
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [presetDomain, setPresetDomain] = useState<PresetDomainKey>(() =>
    detectDomainFromHeadline(headline)
  );

  useEffect(() => {
    if (headline) {
      setPresetDomain(detectDomainFromHeadline(headline));
    }
  }, [headline]);

  const handleSmartAdd = () => {
    const rawName = nameInput.trim();
    const rawDesc = descInput.trim();
    if (!rawName) return;

    // If user entered a description (e.g. "Frontend: React, Next.js"), add as a single Name + Description skill
    if (rawDesc) {
      onChange([
        ...items,
        {
          name: rawName.slice(0, 160),
          description: rawDesc.slice(0, 400),
          level: null,
        },
      ]);
      setNameInput('');
      setDescInput('');
      return;
    }

    // Otherwise split comma / semicolon / newline entries cleanly into multiple tags
    const entries = parseMultiEntryInput(rawName);
    if (entries.length === 0) return;

    const existingLower = new Set(items.map((s) => (s.name || '').toLowerCase()));
    const added = entries
      .filter((entry) => !existingLower.has(entry.toLowerCase()))
      .map((entry) => {
        // Support "Category: item1, item2" only when single line contains a colon
        return { name: entry.slice(0, 160), level: null };
      });

    if (added.length > 0) {
      onChange([...items, ...added]);
    }
    setNameInput('');
  };

  const moveSkill = (idx: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const activeMode = displayStyle || 'auto';
  const showDetailFieldByDefault =
    activeMode === 'detailed' || activeMode === 'bullets' || descInput.length > 0;

  return (
    <div className="space-y-4">
      {onDisplayStyleChange && (
        <SectionDisplayBar
          sectionType="skills"
          value={displayStyle}
          onChange={onDisplayStyleChange}
          extraRight={
            onToggleSkillLevels && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={showSkillLevels}
                  onChange={(e) => onToggleSkillLevels(e.target.checked)}
                  className="rounded text-primary-600 focus:ring-primary-500 h-3.5 w-3.5"
                />
                <span>Show skill levels</span>
              </label>
            )
          }
        />
      )}

      {/* Multi-add & optional Name + Details input bar */}
      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <Input
              placeholder={
                showDetailFieldByDefault
                  ? 'Skill or Category (e.g. Frontend Stack)'
                  : 'Type skill(s) — paste comma-separated list or press Enter...'
              }
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSmartAdd();
                }
              }}
            />
          </div>
          {showDetailFieldByDefault && (
            <div className="flex-1">
              <Input
                placeholder="Details / Tools (e.g. React, TypeScript, Figma)"
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSmartAdd();
                  }
                }}
              />
            </div>
          )}
          <div className="flex gap-2 shrink-0">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleSmartAdd}
              leftIcon={<Plus className="h-4 w-4" />}
              className="flex-1 sm:flex-none"
            >
              Add
            </Button>
            {onOpenAiModal && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenAiModal}
                leftIcon={<Sparkles className="h-3.5 w-3.5 text-primary-600" />}
              >
                AI Suggest
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            Tip: Separate with commas to add multiple at once (e.g.{' '}
            <code className="text-slate-700 dark:text-slate-300">Excel, Budgeting, Forecasting</code>) — or tap any added skill to add notes/level.
          </span>
          {!showDetailFieldByDefault && (
            <button
              type="button"
              onClick={() => setDescInput(' ')}
              className="text-primary-600 dark:text-primary-400 font-semibold hover:underline shrink-0"
            >
              + Add with details
            </button>
          )}
        </div>
      </div>

      {/* Interactive Skills List (Chips or Cards + Expand to Edit Details/Level) */}
      {items.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {items.map((skill, idx) => {
              const isExpanded = expandedIdx === idx;
              const hasExtra = Boolean(skill.description?.trim() || (showSkillLevels && skill.level));
              return (
                <div
                  key={idx}
                  className={`inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    isExpanded
                      ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-400 text-primary-900 dark:text-primary-100'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                    className="inline-flex items-center gap-1.5 text-left"
                    title="Tap to edit name, note, or proficiency level"
                  >
                    <span className="font-semibold">{skill.name}</span>
                    {hasExtra && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 max-w-[140px] truncate">
                        {skill.description ? `: ${skill.description}` : `· ${skill.level}`}
                      </span>
                    )}
                    <SlidersHorizontal className="h-3 w-3 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (expandedIdx === idx) setExpandedIdx(null);
                      onChange(items.filter((_, i) => i !== idx));
                    }}
                    className="p-0.5 text-slate-400 hover:text-rose-500 transition-colors"
                    title="Remove skill"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          {/* Expanded Skill Editor Drawer */}
          {expandedIdx !== null && items[expandedIdx] && (
            <div className="p-3.5 rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50/40 dark:bg-primary-950/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary-700 dark:text-primary-300">
                  Edit Skill #{expandedIdx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={expandedIdx === 0}
                    onClick={() => {
                      moveSkill(expandedIdx, 'up');
                      setExpandedIdx(expandedIdx - 1);
                    }}
                    className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30"
                    title="Move left / up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={expandedIdx === items.length - 1}
                    onClick={() => {
                      moveSkill(expandedIdx, 'down');
                      setExpandedIdx(expandedIdx + 1);
                    }}
                    className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30"
                    title="Move right / down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedIdx(null)}
                    className="text-xs font-semibold text-primary-600 px-2 py-0.5 rounded hover:bg-white dark:hover:bg-slate-900"
                  >
                    Done
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  label="Skill / Category Name"
                  value={items[expandedIdx].name || ''}
                  onChange={(e) => {
                    const next = [...items];
                    next[expandedIdx] = { ...next[expandedIdx], name: e.target.value };
                    onChange(next);
                  }}
                />
                <Input
                  label="Short Description / Tools (Optional)"
                  placeholder="e.g. React, Next.js, Accessibility"
                  value={items[expandedIdx].description || ''}
                  onChange={(e) => {
                    const next = [...items];
                    next[expandedIdx] = { ...next[expandedIdx], description: e.target.value };
                    onChange(next);
                  }}
                />
              </div>
              {showSkillLevels && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mr-1">
                    Proficiency:
                  </span>
                  {[
                    { val: '', label: 'None' },
                    { val: 'beginner', label: 'Beginner' },
                    { val: 'intermediate', label: 'Intermediate' },
                    { val: 'advanced', label: 'Advanced' },
                    { val: 'expert', label: 'Expert' },
                  ].map((lvl) => {
                    const currentLvl = items[expandedIdx].level || '';
                    return (
                      <button
                        key={lvl.val || 'none'}
                        type="button"
                        onClick={() => {
                          const next = [...items];
                          next[expandedIdx] = {
                            ...next[expandedIdx],
                            level: lvl.val ? lvl.val : null,
                          };
                          onChange(next);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                          currentLvl === lvl.val
                            ? 'bg-primary-600 text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Role-Aware Quick-Add Skill Presets */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Quick-Add by Field
          </span>
          <div className="flex flex-wrap gap-1">
            {PRESET_DOMAINS.map((dom) => (
              <button
                key={dom.key}
                type="button"
                onClick={() => setPresetDomain(dom.key)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  presetDomain === dom.key
                    ? 'bg-slate-900 dark:bg-primary-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {dom.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DOMAIN_SKILLS_PRESETS[presetDomain].map((preset, idx) => {
            const exists = items.some((it) => it.name?.toLowerCase() === preset.name.toLowerCase());
            return (
              <button
                key={idx}
                type="button"
                disabled={exists}
                onClick={() => {
                  if (!exists) {
                    onChange([
                      ...items,
                      {
                        name: preset.name,
                        description: preset.description || undefined,
                        level: null,
                      },
                    ]);
                  }
                }}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                  exists
                    ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 opacity-75'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-primary-500 hover:text-primary-600'
                }`}
              >
                {exists ? '✓ ' : '+ '}
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// INTERESTS EDITOR (Supports: Simple Tags, Name + Description, Bullet List)
// ---------------------------------------------------------------------------
interface InterestsEditorProps {
  items: any[];
  onChange: (items: any[]) => void;
  displayStyle?: SectionDisplayStyle | null;
  onDisplayStyleChange?: (style: SectionDisplayStyle) => void;
  headline?: string | null;
}

export function InterestsSectionEditor({
  items,
  onChange,
  displayStyle,
  onDisplayStyleChange,
  headline,
}: InterestsEditorProps) {
  const [quickInput, setQuickInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [presetDomain, setPresetDomain] = useState<PresetDomainKey>(() =>
    detectDomainFromHeadline(headline)
  );

  useEffect(() => {
    if (headline) {
      setPresetDomain(detectDomainFromHeadline(headline));
    }
  }, [headline]);

  const handleAddInterest = () => {
    const raw = quickInput.trim();
    const note = noteInput.trim();
    if (!raw) return;

    if (note) {
      onChange([...items, { name: raw.slice(0, 100), description: note.slice(0, 1000) }]);
      setQuickInput('');
      setNoteInput('');
      return;
    }

    const entries = parseMultiEntryInput(raw);
    const existingLower = new Set(items.map((it) => (it.name || '').toLowerCase()));
    const added = entries
      .filter((entry) => !existingLower.has(entry.toLowerCase()))
      .map((entry) => ({ name: entry.slice(0, 100), description: '' }));
    if (added.length > 0) {
      onChange([...items, ...added]);
    }
    setQuickInput('');
  };

  return (
    <div className="space-y-4">
      {onDisplayStyleChange && (
        <SectionDisplayBar
          sectionType="interests"
          value={displayStyle}
          onChange={onDisplayStyleChange}
        />
      )}

      {/* Multi-add + Optional Note input */}
      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            placeholder="Interest(s) — e.g. Photography, Volunteering, Chess"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddInterest();
              }
            }}
          />
          <Input
            placeholder="Optional detail or highlight..."
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddInterest();
              }
            }}
          />
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleAddInterest}
            leftIcon={<Plus className="h-4 w-4" />}
            className="shrink-0"
          >
            Add
          </Button>
        </div>
        <p className="text-[11px] text-slate-500">
          Add simple comma-separated tags or include a short note for each activity.
        </p>
      </div>

      {/* Role-Aware Preset Chips */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Suggested Interests
          </span>
          <div className="flex flex-wrap gap-1">
            {PRESET_DOMAINS.map((dom) => (
              <button
                key={dom.key}
                type="button"
                onClick={() => setPresetDomain(dom.key)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  presetDomain === dom.key
                    ? 'bg-slate-900 dark:bg-primary-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {dom.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DOMAIN_INTERESTS_PRESETS[presetDomain].map((name, idx) => {
            const exists = items.some((it) => it.name?.toLowerCase() === name.toLowerCase());
            return (
              <button
                key={idx}
                type="button"
                disabled={exists}
                onClick={() => {
                  if (!exists) onChange([...items, { name, description: '' }]);
                }}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                  exists
                    ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 opacity-75'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-primary-500 hover:text-primary-600'
                }`}
              >
                {exists ? '✓ ' : '+ '}
                {name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Items List */}
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((it, idx) => {
            const open = expandedIdx === idx || !it.name;
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50/70 dark:bg-slate-900/60">
                  <button
                    type="button"
                    onClick={() => setExpandedIdx(open ? null : idx)}
                    className="flex-1 text-left flex items-center gap-2 min-w-0"
                  >
                    {open ? (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    )}
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {it.name || `Interest #${idx + 1}`}
                    </span>
                    {it.description && !open && (
                      <span className="text-xs text-slate-500 truncate hidden sm:inline">
                        — {it.description}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((_, i) => i !== idx))}
                    className="p-1 text-slate-400 hover:text-rose-500"
                    title="Delete interest"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {open && (
                  <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-slate-100 dark:border-slate-800">
                    <Input
                      label="Interest / Activity *"
                      placeholder="e.g. Community Coaching"
                      value={it.name || ''}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], name: e.target.value };
                        onChange(next);
                      }}
                    />
                    <Input
                      label="Short Description / Highlight (Optional)"
                      placeholder="e.g. Mentor youth teams twice weekly"
                      value={it.description || ''}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], description: e.target.value };
                        onChange(next);
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

