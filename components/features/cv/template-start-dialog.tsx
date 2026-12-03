'use client';

import React, { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { TemplatePreviewFrame } from '@/components/features/cv/template-preview-frame';
import { ArrowRight, Camera, FileText, Sparkles, X } from 'lucide-react';

export interface SelectedTemplateMeta {
  key: string;
  name: string;
  category: string;
  supportsPhoto?: boolean;
  isAts?: boolean;
  description?: string;
}

interface TemplateStartDialogProps {
  isOpen: boolean;
  onClose: () => void;
  template: SelectedTemplateMeta | null;
  cvTitle: string;
  onTitleChange: (nextTitle: string) => void;
  onStart: (e: React.FormEvent) => void;
  loading?: boolean;
}

export function TemplateStartDialog({
  isOpen,
  onClose,
  template,
  cvTitle,
  onTitleChange,
  onStart,
  loading = false,
}: TemplateStartDialogProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, loading, onClose]);

  if (!isOpen || !template) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-start-title"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl p-4 sm:p-6 pb-6 space-y-4 animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
        {/* Mobile bottom-sheet pull handle */}
        <div className="sm:hidden mx-auto w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mb-1" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
              <Sparkles className="h-3 w-3" />
              Ready for Step 2
            </span>
            <h3 id="template-start-title" className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Name Your CV &amp; Start
            </h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selected Template Summary Card */}
        <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
          <div className="w-16 sm:w-20 aspect-[1/1.38] rounded-lg overflow-hidden bg-white border border-slate-200 dark:border-slate-800 shrink-0 shadow-xs">
            <TemplatePreviewFrame templateKey={template.key} />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="default" className="text-[10px]">
                {template.category}
              </Badge>
              {template.supportsPhoto ? (
                <Badge variant="primary" className="text-[10px] inline-flex items-center gap-0.5">
                  <Camera className="h-2.5 w-2.5" />
                  <span>Photo</span>
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] inline-flex items-center gap-0.5">
                  <FileText className="h-2.5 w-2.5" />
                  <span>No Photo</span>
                </Badge>
              )}
              {template.isAts && (
                <Badge variant="success" className="text-[10px]">
                  ATS Ready
                </Badge>
              )}
            </div>
            <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
              {template.name}
            </p>
            {template.description && (
              <p className="text-xs text-slate-500 line-clamp-2">{template.description}</p>
            )}
          </div>
        </div>

        <form onSubmit={onStart} className="space-y-4">
          <Input
            label="Rename Your CV"
            placeholder="e.g. Software Engineer CV - Google"
            value={cvTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            helperText="Give this resume a clear name so you can find it later."
            autoFocus
          />

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              Change Template
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              Start Giving Details
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

