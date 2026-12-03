'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Check } from 'lucide-react';

export interface SelectedTemplateMeta {
  key: string;
  name: string;
  category?: string;
  supportsPhoto?: boolean;
  isAts?: boolean;
  description?: string;
}

interface TemplateActionBarProps {
  isOpen: boolean;
  onCancel: () => void;
  template: SelectedTemplateMeta | null;
  cvTitle: string;
  onTitleChange: (nextTitle: string) => void;
  onContinue: (e: React.FormEvent) => void;
  loading?: boolean;
}

export function TemplateActionBar({
  isOpen,
  onCancel,
  template,
  cvTitle,
  onTitleChange,
  onContinue,
  loading = false,
}: TemplateActionBarProps) {
  if (!isOpen || !template) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-[0_-8px_24px_-8px_rgba(15,23,42,0.16)] animate-in slide-in-from-bottom-3 duration-150"
      role="region"
      aria-label="Selected template actions"
    >
      <form
        onSubmit={onContinue}
        className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3"
      >
        <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0 min-w-0">
          <Badge variant="primary" className="text-xs px-2.5 py-1 inline-flex items-center gap-1 max-w-[220px] truncate">
            <Check className="h-3 w-3 shrink-0" />
            <span className="truncate">{template.name}</span>
          </Badge>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0">
          <Input
            value={cvTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Enter CV name..."
            aria-label="CV Name"
            className="h-9 text-sm flex-1 min-w-0"
          />

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 sm:flex-initial h-9"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={loading}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="flex-1 sm:flex-initial h-9 whitespace-nowrap"
            >
              Continue Wizard
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
