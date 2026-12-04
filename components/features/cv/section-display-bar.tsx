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
    { value: 'tags', label: 'Tags' },
    { value: 'detailed', label: 'With Details' },
    { value: 'bullets', label: 'Bullets' },
  ],
  interests: [
    { value: 'auto', label: 'Auto' },
    { value: 'tags', label: 'Tags' },
    { value: 'detailed', label: 'With Note' },
    { value: 'bullets', label: 'Bullets' },
  ],
  strengths: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Title + Note' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'tags', label: 'Tags' },
  ],
  projects: [
    { value: 'auto', label: 'Auto' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'paragraph', label: 'Paragraph' },
    { value: 'tags', label: 'Compact' },
  ],
  experience: [
    { value: 'auto', label: 'Auto' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'paragraph', label: 'Paragraph' },
  ],
  education: [
    { value: 'auto', label: 'Auto' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'paragraph', label: 'Paragraph' },
  ],
  certifications: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Detailed' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'tags', label: 'Tags' },
  ],
  awards: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Detailed' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'tags', label: 'Tags' },
  ],
  languages: [
    { value: 'auto', label: 'Inline' },
    { value: 'bullets', label: 'Bullets' },
  ],
  custom: [
    { value: 'auto', label: 'Auto' },
    { value: 'detailed', label: 'Title + Note' },
    { value: 'bullets', label: 'Bullets' },
    { value: 'tags', label: 'Tags' },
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
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2 flex-wrap min-w-0">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
          <LayoutList className="h-3.5 w-3.5 text-primary-600 dark:text-primary-400" />
          Format:
        </span>
        <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-all ${
                active === opt.value
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-700/70'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      {extraRight && <div className="flex items-center shrink-0">{extraRight}</div>}
    </div>
  );
}

