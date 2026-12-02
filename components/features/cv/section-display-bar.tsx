'use client';

import React from 'react';
import { LayoutList } from 'lucide-react';
import type { SectionDisplayStyle } from '@/lib/cv/schema';

export interface DisplayOption {
  value: SectionDisplayStyle;
  label: string;
}

const OPTIONS_BY_TYPE: Record<string, DisplayOption[]> = {
  skills: [
    { value: 'auto', label: 'Auto' },
    { value: 'tags', label: 'Simple Tags' },
    { value: 'detailed', label: 'Name + Details' },
    { value: 'bullets', label: 'Bullet List' },
  ],
  interests: [
    { value: 'auto', label: 'Auto' },
    { value: 'tags', label: 'Simple Tags' },
    { value: 'detailed', label: 'Name + Note' },
    { value: 'bullets', label: 'Bullet List' },
  ],
  strengths: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Title + Summary' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'tags', label: 'Compact Tags' },
  ],
  projects: [
    { value: 'auto', label: 'Auto' },
    { value: 'bullets', label: 'Bullet Points' },
    { value: 'paragraph', label: 'Short Note' },
    { value: 'tags', label: 'Compact List' },
  ],
  experience: [
    { value: 'auto', label: 'Auto (Bullets)' },
    { value: 'bullets', label: 'Bullet Points' },
    { value: 'paragraph', label: 'Paragraph' },
  ],
  education: [
    { value: 'auto', label: 'Auto' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'paragraph', label: 'Short Note' },
  ],
  certifications: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Detailed' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'tags', label: 'Compact Tags' },
  ],
  awards: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Detailed' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'tags', label: 'Compact Tags' },
  ],
  languages: [
    { value: 'auto', label: 'Inline' },
    { value: 'bullets', label: 'Bullet List' },
  ],
  custom: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Title + Details' },
    { value: 'bullets', label: 'Bullet Points' },
    { value: 'tags', label: 'Simple Tags' },
  ],
};

interface SectionDisplayBarProps {
  sectionType: string;
  value?: SectionDisplayStyle | null;
  onChange: (style: SectionDisplayStyle) => void;
  extraRight?: React.ReactNode;
}

export function SectionDisplayBar({
  sectionType,
  value,
  onChange,
  extraRight,
}: SectionDisplayBarProps) {
  const options = OPTIONS_BY_TYPE[sectionType];
  if (!options) return null;
  const active = value || 'auto';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <LayoutList className="h-3.5 w-3.5 text-primary-500" />
          Show as:
        </span>
        <div className="flex flex-wrap gap-1">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                active === opt.value
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      {extraRight}
    </div>
  );
}

