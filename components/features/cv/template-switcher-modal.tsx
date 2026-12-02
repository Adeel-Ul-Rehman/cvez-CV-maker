'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TemplatePreviewFrame } from '@/components/features/cv/template-preview-frame';
import { TEMPLATES, templateSupportsPhoto } from '@/templates/registry';
import { Search, Check, Camera, FileText, Sparkles } from 'lucide-react';

interface SwitcherItem {
  key: string;
  name: string;
  category: string;
  isAts: boolean;
  supportsPhoto: boolean;
  description: string;
  defaultConfig?: any;
  layoutHints?: any;
}

interface TemplateSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTemplateKey: string;
  onSelectTemplate: (
    key: string,
    meta?: { name?: string; supportsPhoto?: boolean; defaultConfig?: any; layoutHints?: any }
  ) => void;
}

const DEFAULT_ITEMS: SwitcherItem[] = TEMPLATES.map((t) => ({
  key: t.key,
  name: t.name,
  category: t.category,
  isAts:
    t.category === 'ATS' ||
    t.category === 'USA' ||
    t.category === 'UK' ||
    t.category === 'Simple' ||
    t.layoutHints?.columns === 1,
  supportsPhoto: Boolean(t.defaultConfig?.showPhoto),
  description: t.description,
}));

export function TemplateSwitcherModal({
  isOpen,
  onClose,
  currentTemplateKey,
  onSelectTemplate,
}: TemplateSwitcherModalProps) {
  const [items, setItems] = useState<SwitcherItem[]>(DEFAULT_ITEMS);
  const [search, setSearch] = useState('');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'with-photo' | 'no-photo'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetch('/api/templates')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.templates) return;
        setItems(
          json.templates.map((t: any) => ({
            key: t.key,
            name: t.name,
            category: t.category,
            isAts: Boolean(t.isAts),
            supportsPhoto:
              t.supportsPhoto !== undefined ? Boolean(t.supportsPhoto) : templateSupportsPhoto(t.key),
            description: t.description || '',
            defaultConfig: t.defaultConfig,
            layoutHints: t.layoutHints,
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    setVisibleCount(12);
  }, [search, photoFilter, categoryFilter, isOpen]);

  const categories = ['All', 'ATS', 'Modern', 'Creative', 'Executive', 'Minimal', 'Tech', 'EU', 'Academic'];

  const filtered = items.filter((tpl) => {
    if (photoFilter === 'with-photo' && !tpl.supportsPhoto) return false;
    if (photoFilter === 'no-photo' && tpl.supportsPhoto) return false;
    if (categoryFilter !== 'All') {
      if (categoryFilter === 'ATS') {
        if (!tpl.isAts) return false;
      } else if (tpl.category !== categoryFilter) {
        return false;
      }
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${tpl.name} ${tpl.category} ${tpl.description}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  // Put currently active template first if visible in filter
  const ordered = [...filtered].sort((a, b) => {
    if (a.key === currentTemplateKey) return -1;
    if (b.key === currentTemplateKey) return 1;
    return 0;
  });

  const displayed = ordered.slice(0, visibleCount);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Switch Resume Template"
      description="Your details stay intact — preview and switch across all 108+ designs anytime."
      size="xl"
    >
      <div className="space-y-4">
        {/* Search + Photo Toggle */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              placeholder="Search by style, profession, or region (e.g. Zurich, ATS, Nurse)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs sm:text-sm"
            />
          </div>
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start sm:self-auto shrink-0">
            {[
              { k: 'all', label: 'All' },
              { k: 'with-photo', label: 'With Photo' },
              { k: 'no-photo', label: 'No Photo' },
            ].map((p) => (
              <button
                key={p.k}
                type="button"
                onClick={() => setPhotoFilter(p.k as any)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  photoFilter === p.k
                    ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                categoryFilter === cat
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid of Visual Previews */}
        <div className="max-h-[56vh] overflow-y-auto pr-1">
          {displayed.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              No templates match &ldquo;{search}&rdquo;. Try another keyword or clear filters.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {displayed.map((tpl) => {
                const isActive = tpl.key === currentTemplateKey;
                return (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => {
                      onSelectTemplate(tpl.key, {
                        name: tpl.name,
                        supportsPhoto: tpl.supportsPhoto,
                        defaultConfig: tpl.defaultConfig,
                        layoutHints: tpl.layoutHints,
                      });
                      onClose();
                    }}
                    className={`group text-left rounded-xl border-2 p-2 transition-all bg-white dark:bg-slate-900 flex flex-col justify-between ${
                      isActive
                        ? 'border-primary-600 ring-2 ring-primary-500/20 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 hover:border-primary-400'
                    }`}
                  >
                    <div className="relative aspect-[1/1.38] w-full rounded-lg overflow-hidden bg-white border border-slate-100 dark:border-slate-800 mb-2">
                      <TemplatePreviewFrame templateKey={tpl.key} />
                      <div
                        className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold flex items-center gap-0.5 ${
                          tpl.supportsPhoto
                            ? 'bg-emerald-600/90 text-white'
                            : 'bg-slate-800/85 text-white'
                        }`}
                      >
                        {tpl.supportsPhoto ? (
                          <Camera className="h-2.5 w-2.5" />
                        ) : (
                          <FileText className="h-2.5 w-2.5" />
                        )}
                        <span>{tpl.supportsPhoto ? 'Photo' : 'Text'}</span>
                      </div>
                      {isActive && (
                        <div className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-sm">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {tpl.name}
                        </span>
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 shrink-0">
                          {tpl.category}
                        </Badge>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {visibleCount < ordered.length && (
            <div className="pt-4 flex justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((c) => c + 12)}
                leftIcon={<Sparkles className="h-3.5 w-3.5 text-primary-600" />}
              >
                Load More ({ordered.length - displayed.length} left)
              </Button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

