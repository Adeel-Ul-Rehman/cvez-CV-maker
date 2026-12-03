'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TemplateRecommendModal } from '@/components/features/ai/template-recommend-modal';
import { TailorExistingCvPanel } from '@/components/features/ai/tailor-existing-cv-panel';
import { TemplateStartDialog } from '@/components/features/cv/template-start-dialog';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import { Sparkles, ArrowRight, Check, Camera, FileText, Search, Layers } from 'lucide-react';
import { TemplatePreviewFrame } from '@/components/features/cv/template-preview-frame';
import { Spinner } from '@/components/ui/spinner';
import { TEMPLATES, templateSupportsPhoto } from '@/templates/registry';

interface TemplateOption {
  key: string;
  name: string;
  category: string;
  ats: boolean;
  supportsPhoto: boolean;
  description: string;
  sampleUrl: string;
}

const DEFAULT_TEMPLATES: TemplateOption[] = TEMPLATES.map((t) => ({
  key: t.key,
  name: t.name,
  category: t.category,
  ats:
    t.category === 'ATS' ||
    t.category === 'USA' ||
    t.category === 'UK' ||
    t.category === 'Simple' ||
    t.layoutHints?.columns === 1,
  supportsPhoto: Boolean(t.defaultConfig?.showPhoto),
  description: t.description,
  sampleUrl: `/api/templates/${t.key}/sample-preview`,
}));

function NewCvForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedTemplate = searchParams.get('template');
  const initialMode = searchParams.get('mode') === 'tailor' ? 'tailor' : 'template';
  const { user } = useAppSelector((state) => state.auth);

  const [creationMode, setCreationMode] = useState<'template' | 'tailor'>(initialMode);

  const [templateOptions, setTemplateOptions] = useState<TemplateOption[]>(DEFAULT_TEMPLATES);
  const [selectedTemplate, setSelectedTemplate] = useState<string>(
    preselectedTemplate || 'adeel-signature'
  );
  const [cvTitle, setCvTitle] = useState('My CV');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'with-photo' | 'no-photo'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [templateSearch, setTemplateSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(18);
  const [loading, setLoading] = useState(false);
  const [recommendModalOpen, setRecommendModalOpen] = useState(false);
  const [startDialogOpen, setStartDialogOpen] = useState(Boolean(preselectedTemplate));

  useEffect(() => {
    async function fetchTemplates() {
      try {
        const res = await fetch('/api/templates');
        if (res.ok) {
          const json = await res.json();
          if (json?.templates && Array.isArray(json.templates)) {
            const mapped = json.templates.map((t: any) => ({
              key: t.key,
              name: t.name,
              category: t.category,
              ats: t.isAts,
              supportsPhoto:
                t.supportsPhoto !== undefined
                  ? Boolean(t.supportsPhoto)
                  : templateSupportsPhoto(t.key),
              description: t.description,
              sampleUrl: t.sampleUrl,
            }));
            setTemplateOptions(mapped);
          }
        }
      } catch {
        // Fallback to DEFAULT_TEMPLATES
      }
    }
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (preselectedTemplate) {
      setSelectedTemplate(preselectedTemplate);
      setStartDialogOpen(true);
    }
  }, [preselectedTemplate]);

  const activeTemplateMeta =
    templateOptions.find((t) => t.key === selectedTemplate) || templateOptions[0] || null;

  const handleSelectTemplateCard = (key: string) => {
    setSelectedTemplate(key);
    setStartDialogOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cvTitle.trim()) {
      toastError('Title required', 'Please provide a name for your CV document.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post<{ cv: { id: string } }>('/api/cv', {
        title: cvTitle.trim(),
        templateKey: selectedTemplate,
      });

      if (res.data?.cv?.id) {
        toastSuccess('CV Document Initialized', 'Let’s enter your details step by step.');
        router.push(`/cv/${res.data.cv.id}/wizard`);
      }
    } catch (err: any) {
      toastError(err.message || 'Failed to create CV');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setVisibleCount(18);
  }, [photoFilter, categoryFilter, templateSearch]);

  const filteredOptions = templateOptions.filter((tpl) => {
    if (photoFilter === 'with-photo' && !tpl.supportsPhoto) return false;
    if (photoFilter === 'no-photo' && tpl.supportsPhoto) return false;
    if (categoryFilter !== 'All') {
      if (categoryFilter === 'ATS') {
        if (!tpl.ats) return false;
      } else if (tpl.category !== categoryFilter) {
        return false;
      }
    }
    if (templateSearch.trim()) {
      const q = templateSearch.trim().toLowerCase();
      if (!`${tpl.name} ${tpl.category} ${tpl.description}`.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  // Ensure preselected/selected template appears at top if in current filter
  const orderedOptions = [...filteredOptions].sort((a, b) => {
    if (a.key === preselectedTemplate) return -1;
    if (b.key === preselectedTemplate) return 1;
    return 0;
  });

  const displayedOptions = orderedOptions.slice(0, visibleCount);
  const hasMoreTemplates = visibleCount < orderedOptions.length;

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 py-4 sm:py-6 px-1 sm:px-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display">
            {creationMode === 'tailor' ? 'Import & Tailor CV for a Job' : 'Create a New CV'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {creationMode === 'tailor'
              ? 'Upload your existing CV (.pdf, .docx, image) + target job description to auto-select the best layout and tailor content.'
              : `Choose any layout from ${templateOptions.length}+ designs and name your document.`}
          </p>
        </div>

        {/* Clean 2-Mode Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCreationMode('template')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              creationMode === 'template'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-primary-600" />
            <span>Choose Template</span>
          </button>
          <button
            type="button"
            onClick={() => setCreationMode('tailor')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              creationMode === 'tailor'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-primary-600" />
            <span>Import &amp; Tailor</span>
          </button>
        </div>
      </div>

      {creationMode === 'tailor' ? (
        <TailorExistingCvPanel />
      ) : (
      <>
      <div className="flex justify-end -mt-2">
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => setRecommendModalOpen(true)}
          leftIcon={<Sparkles className="h-4 w-4 text-primary-600" />}
          className="text-xs sm:text-sm bg-white dark:bg-slate-900"
        >
          AI Template Advisor
        </Button>
      </div>

      <form onSubmit={handleCreate} className="space-y-6 sm:space-y-8">
        {/* Step 1: Template Selection (2 columns on mobile, 3 on md) */}
        <div className="space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center h-6 w-6 rounded-full bg-primary-600 text-white font-bold text-xs">
                1
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Select Your Template
              </h2>
            </div>

            {/* Category filter pills: All vs With Photo vs Without Photo */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl self-start sm:self-auto">
              {[
                { key: 'all', label: 'All' },
                { key: 'with-photo', label: 'With Photo' },
                { key: 'no-photo', label: 'No Photo' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPhotoFilter(opt.key as any)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors ${
                    photoFilter === opt.key
                      ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search + Category filter pills */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative sm:w-64 shrink-0">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder={`Search ${templateOptions.length} templates (e.g. nurse, finance)...`}
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar flex-1">
              {['All', 'Simple', 'ATS', 'Business', 'Modern', 'Creative', 'USA', 'UK', 'EU', 'Asian', 'Academic', 'Technical', 'Minimal'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    categoryFilter === cat
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>
              Showing <strong className="text-slate-800 dark:text-slate-200">{displayedOptions.length}</strong> of{' '}
              <strong className="text-slate-800 dark:text-slate-200">{orderedOptions.length}</strong> templates
            </span>
          </div>

          <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
            {displayedOptions.map((tpl) => {
              const isSelected = selectedTemplate === tpl.key;

              return (
                <div
                  key={tpl.key}
                  onClick={() => handleSelectTemplateCard(tpl.key)}
                  className={`group relative rounded-xl sm:rounded-2xl cursor-pointer border-2 transition-all p-2 sm:p-3 flex flex-col justify-between bg-white dark:bg-slate-900 ${
                    isSelected
                      ? 'border-primary-600 ring-2 ring-primary-500/20 shadow-md sm:shadow-lg'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="relative aspect-[1/1.38] w-full rounded-lg sm:rounded-xl overflow-hidden bg-white mb-2 sm:mb-3 border border-slate-100 dark:border-slate-800">
                    <TemplatePreviewFrame templateKey={tpl.key} />

                    {/* Photo / No-Photo Category Pill */}
                    <div className="absolute top-1.5 left-1.5 pointer-events-none">
                      {tpl.supportsPhoto ? (
                        <Badge
                          variant="primary"
                          className="bg-blue-600/90 text-white text-[9px] sm:text-[10px] px-1.5 py-0.5 backdrop-blur-xs inline-flex items-center gap-0.5"
                        >
                          <Camera className="h-2.5 w-2.5" />
                          <span>Photo</span>
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 text-[9px] sm:text-[10px] px-1.5 py-0.5 backdrop-blur-xs inline-flex items-center gap-0.5"
                        >
                          <FileText className="h-2.5 w-2.5" />
                          <span>No Photo</span>
                        </Badge>
                      )}
                    </div>

                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-md">
                        <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[3]" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-0.5 sm:space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate">
                        {tpl.name}
                      </h3>
                      {tpl.ats && (
                        <Badge variant="success" className="text-[9px] py-0 px-1 hidden sm:inline-flex shrink-0">
                          ATS
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 leading-tight line-clamp-1 sm:line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {hasMoreTemplates && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((prev) => prev + 18)}
              >
                Load More Templates ({orderedOptions.length - displayedOptions.length} remaining)
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setVisibleCount(orderedOptions.length)}
                className="text-xs text-slate-500"
              >
                Show All {orderedOptions.length}
              </Button>
            </div>
          )}
        </div>
      </form>

      {/* Floating Bottom Bar so Next Step is always visible without scrolling */}
      {!startDialogOpen && activeTemplateMeta && (
        <div className="sticky bottom-3 z-30 mt-2">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl p-3 sm:px-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="min-w-0 flex items-center justify-between sm:justify-start gap-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                  Selected Template
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {activeTemplateMeta.name}
                </p>
              </div>
              <Badge variant="outline" className="text-[10px] shrink-0">
                {cvTitle || 'My CV'}
              </Badge>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setStartDialogOpen(true)}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                Rename &amp; Start Giving Details
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Below / Responsive Quick-Start Dialog on Template Click */}
      <TemplateStartDialog
        isOpen={startDialogOpen}
        onClose={() => setStartDialogOpen(false)}
        template={
          activeTemplateMeta
            ? {
                key: activeTemplateMeta.key,
                name: activeTemplateMeta.name,
                category: activeTemplateMeta.category,
                supportsPhoto: activeTemplateMeta.supportsPhoto,
                isAts: activeTemplateMeta.ats,
                description: activeTemplateMeta.description,
              }
            : null
        }
        cvTitle={cvTitle}
        onTitleChange={setCvTitle}
        onStart={handleCreate}
        loading={loading}
      />

      {/* AI Recommend Modal */}
      <TemplateRecommendModal
        isOpen={recommendModalOpen}
        onClose={() => setRecommendModalOpen(false)}
        onSelectTemplate={(key) => {
          setSelectedTemplate(key);
          setRecommendModalOpen(false);
          setStartDialogOpen(true);
          toastSuccess('Template Selected', `Selected template: ${key}`);
        }}
      />
      </>
      )}
    </div>
  );
}

export default function NewCvPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center">
          <Spinner size="lg" />
        </div>
      }
    >
      <NewCvForm />
    </Suspense>
  );
}
