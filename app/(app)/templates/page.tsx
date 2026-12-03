'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient, ApiError } from '@/lib/api-client';
import { TemplateActionBar } from '@/components/features/cv/template-start-dialog';
import {
  Sparkles,
  Search,
  Eye,
  ArrowRight,
  Filter,
  CheckCircle,
  Layers,
  Camera,
  FileText,
} from 'lucide-react';
import { TemplatePreviewFrame } from '@/components/features/cv/template-preview-frame';
import { TEMPLATES, templateSupportsPhoto } from '@/templates/registry';

interface TemplateItem {
  key: string;
  name: string;
  description: string;
  category: string;
  isAts: boolean;
  supportsPhoto?: boolean;
  sampleUrl: string;
}

const ALL_TEMPLATES: TemplateItem[] = TEMPLATES.map((t) => ({
  key: t.key,
  name: t.name,
  description: t.description,
  category: t.category,
  isAts:
    t.category === 'ATS' ||
    t.category === 'USA' ||
    t.category === 'UK' ||
    t.category === 'Simple' ||
    t.layoutHints?.columns === 1,
  supportsPhoto: Boolean(t.defaultConfig?.showPhoto),
  sampleUrl: `/api/templates/${t.key}/sample-preview`,
}));

const CATEGORIES = [
  'All',
  'Simple',
  'ATS',
  'Business',
  'Modern',
  'Creative',
  'USA',
  'UK',
  'EU',
  'Asian',
  'Academic',
  'Technical',
  'Minimal',
];

export default function TemplatesPage() {
  const router = useRouter();
  const [templatesList, setTemplatesList] = useState<TemplateItem[]>(ALL_TEMPLATES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'with-photo' | 'no-photo'>('all');
  const [atsOnly, setAtsOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(18);
  const [aiSearching, setAiSearching] = useState(false);
  const [aiRanking, setAiRanking] = useState<{ templateKey: string; relevance: number; reason: string }[] | null>(null);
  const [selectedForStart, setSelectedForStart] = useState<TemplateItem | null>(null);
  const [cvTitle, setCvTitle] = useState('My CV');
  const [creatingCv, setCreatingCv] = useState(false);

  const handleOpenTemplateStart = (template: TemplateItem) => {
    setSelectedForStart(template);
    setCvTitle('My CV');
  };

  const handleConfirmTemplateStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedForStart) return;
    if (!cvTitle.trim()) {
      toastError('Title required', 'Please enter a name for your CV.');
      return;
    }

    setCreatingCv(true);
    try {
      const res = await apiClient.post<{ cv: { id: string } }>('/api/cv', {
        title: cvTitle.trim(),
        templateKey: selectedForStart.key,
      });
      if (res.data?.cv?.id) {
        toastSuccess('CV Created', 'Let’s enter your details step by step.');
        router.push(`/cv/${res.data.cv.id}/wizard`);
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        router.push(`/login?redirect=${encodeURIComponent(`/cv/new?template=${selectedForStart.key}`)}`);
        return;
      }
      toastError('Could not create CV', err?.message || 'Please try again.');
    } finally {
      setCreatingCv(false);
    }
  };

  React.useEffect(() => {
    async function loadTemplates() {
      try {
        const res = await fetch('/api/templates');
        if (res.ok) {
          const json = await res.json();
          if (json?.templates && Array.isArray(json.templates)) {
            setTemplatesList(json.templates);
          }
        }
      } catch (err) {
        // Keeps fallback
      }
    }
    loadTemplates();
  }, []);

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return;

    setAiSearching(true);
    try {
      const res = await apiClient.post<{
        results: { templateKey: string; relevance: number; reason: string }[];
      }>('/api/ai/template-search', {
        query: searchQuery.trim(),
      });

      if (res.data?.results) {
        setAiRanking(res.data.results);
      }
    } catch (err: any) {
      toastError(err.message || 'AI search failed');
    } finally {
      setAiSearching(false);
    }
  };

  const clearAiSearch = () => {
    setSearchQuery('');
    setAiRanking(null);
  };

  // Filter templates
  const filteredTemplates = templatesList.filter((tpl) => {
    const hasPhoto = tpl.supportsPhoto ?? templateSupportsPhoto(tpl.key);
    if (photoFilter === 'with-photo' && !hasPhoto) return false;
    if (photoFilter === 'no-photo' && hasPhoto) return false;
    if (atsOnly && !tpl.isAts) return false;
    if (selectedCategory !== 'All') {
      if (selectedCategory === 'ATS') {
        if (!tpl.isAts) return false;
      } else if (tpl.category !== selectedCategory) {
        return false;
      }
    }
    if (!aiRanking && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${tpl.name} ${tpl.category} ${tpl.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => {
    if (aiRanking) {
      const rankA = aiRanking.find((r) => r.templateKey === a.key)?.relevance || 0;
      const rankB = aiRanking.find((r) => r.templateKey === b.key)?.relevance || 0;
      return rankB - rankA;
    }
    return 0;
  });

  // Reset visible count whenever filters or search change
  React.useEffect(() => {
    setVisibleCount(18);
  }, [selectedCategory, photoFilter, atsOnly, searchQuery, aiRanking]);

  const displayedTemplates = filteredTemplates.slice(0, visibleCount);
  const hasMore = visibleCount < filteredTemplates.length;

  return (
    <div className={`space-y-6 max-w-7xl mx-auto px-2 sm:px-6 ${selectedForStart ? 'pb-36 sm:pb-24' : ''}`}>
      {/* Header & AI Search Bar */}
      <div className="space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 font-display">
              CV Templates
            </h1>
            <Badge variant="primary" className="text-xs px-2.5 py-0.5 font-semibold">
              {templatesList.length}+ Free
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Select any template below to start building your CV.
          </p>
        </div>

        {/* AI Matcher Search Bar (Clean Command Surface) */}
        <form
          onSubmit={handleAiSearch}
          className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary-600 dark:text-primary-400" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                AI Role Matcher
              </span>
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Describe your target role &amp; country for smart picks
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Input
                placeholder="e.g. 'Software Engineer in Germany' or 'Nurse UK with photo'..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="text-xs sm:text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={aiSearching}
                leftIcon={<Search className="h-4 w-4" />}
                className="shrink-0"
              >
                Find Best Match
              </Button>
              {aiRanking && (
                <Button variant="ghost" size="md" onClick={clearAiSearch} className="shrink-0">
                  Reset
                </Button>
              )}
            </div>
          </div>
        </form>

        {/* Mobile Horizontal Category Pills */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? 'bg-primary-600 text-white font-semibold shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAtsOnly(!atsOnly)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              atsOnly
                ? 'bg-emerald-600 text-white font-semibold'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {atsOnly ? '✓ ATS Only' : 'ATS Only'}
          </button>
          <button
            type="button"
            onClick={() =>
              setPhotoFilter(photoFilter === 'with-photo' ? 'all' : 'with-photo')
            }
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              photoFilter === 'with-photo'
                ? 'bg-blue-600 text-white font-semibold'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {photoFilter === 'with-photo' ? '✓ With Photo' : 'With Photo'}
          </button>
          <button
            type="button"
            onClick={() =>
              setPhotoFilter(photoFilter === 'no-photo' ? 'all' : 'no-photo')
            }
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              photoFilter === 'no-photo'
                ? 'bg-slate-700 text-white font-semibold'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {photoFilter === 'no-photo' ? '✓ No Photo' : 'No Photo'}
          </button>
        </div>
      </div>

      {/* Main Grid with Left Filter Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8">
        {/* Filters Panel (Desktop) */}
        <div className="hidden lg:block space-y-6 lg:border-r lg:border-slate-200 dark:lg:border-slate-800 lg:pr-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <Filter className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Filter Formats
            </h3>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Category
            </h4>
            <div className="space-y-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <span>{cat}</span>
                  {selectedCategory === cat && <CheckCircle className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Photo Layout
            </h4>
            <div className="space-y-1.5">
              {[
                { key: 'all', label: 'All Templates' },
                { key: 'with-photo', label: 'With Profile Photo' },
                { key: 'no-photo', label: 'Without Photo (Text Only)' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPhotoFilter(opt.key as any)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                    photoFilter === opt.key
                      ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <span>{opt.label}</span>
                  {photoFilter === opt.key && <CheckCircle className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <Checkbox
              id="ats-filter"
              label="ATS-Friendly Only"
              helperText="Strictly single-column, standard headings"
              checked={atsOnly}
              onChange={(e) => setAtsOnly(e.target.checked)}
            />
          </div>
        </div>

        {/* Templates Grid: 2 Columns on Mobile, 2 on MD, 3 on XL */}
        <div className="lg:col-span-3 space-y-6">
          {filteredTemplates.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-10 w-10 text-slate-400" />}
              title="No templates match your filters"
              description="Try selecting a different category or clearing the ATS-only filter."
              action={{
                label: 'Reset Filters',
                onClick: () => {
                  setSelectedCategory('All');
                  setPhotoFilter('all');
                  setAtsOnly(false);
                  setAiRanking(null);
                },
              }}
            />
          ) : (
            <>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing <strong className="text-slate-900 dark:text-white">{displayedTemplates.length}</strong> of{' '}
                <strong className="text-slate-900 dark:text-white">{filteredTemplates.length}</strong> templates
              </span>
            </div>
            <div className="grid grid-cols-1 min-[440px]:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-6">
              {displayedTemplates.map((template) => {
                const aiMatch = aiRanking?.find((r) => r.templateKey === template.key);

                return (
                  <Card
                    key={template.key}
                    className={`group relative overflow-hidden flex flex-col hover:shadow-xl transition-all duration-300 rounded-xl sm:rounded-2xl ${
                      selectedForStart?.key === template.key
                        ? 'border-2 border-primary-600 ring-2 ring-primary-500/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Thumbnail Preview Area with Live Iframe Mini */}
                    <div className="relative aspect-[1/1.38] w-full bg-white overflow-hidden border-b border-slate-200 dark:border-slate-800">
                      <Link href={`/templates/${template.key}/preview`} className="block w-full h-full">
                        <TemplatePreviewFrame templateKey={template.key} />
                      </Link>

                      {/* Hover Overlay (Desktop) */}
                      <div className="hidden sm:flex absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex-col items-center justify-center gap-3 p-4 backdrop-blur-xs">
                        <Link href={`/templates/${template.key}/preview`}>
                          <Button variant="secondary" size="sm" leftIcon={<Eye className="h-4 w-4" />}>
                            Full Preview
                          </Button>
                        </Link>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleOpenTemplateStart(template)}
                          rightIcon={<ArrowRight className="h-4 w-4" />}
                        >
                          Use Template
                        </Button>
                      </div>

                      {/* Badges on Thumbnail */}
                      <div className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 flex flex-wrap gap-1 pointer-events-none">
                        <Badge
                          variant="default"
                          className="bg-white/95 dark:bg-slate-900/95 text-[9px] sm:text-xs px-1.5 py-0.5 backdrop-blur-xs font-medium"
                        >
                          {template.category}
                        </Badge>
                        {(template.supportsPhoto ?? templateSupportsPhoto(template.key)) ? (
                          <Badge
                            variant="primary"
                            className="bg-blue-600/90 text-white text-[9px] sm:text-[11px] px-1.5 py-0.5 backdrop-blur-xs inline-flex items-center gap-0.5"
                          >
                            <Camera className="h-2.5 w-2.5" />
                            <span>Photo</span>
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 text-[9px] sm:text-[11px] px-1.5 py-0.5 backdrop-blur-xs inline-flex items-center gap-0.5"
                          >
                            <FileText className="h-2.5 w-2.5" />
                            <span>No Photo</span>
                          </Badge>
                        )}
                        {template.isAts && (
                          <Badge
                            variant="success"
                            className="bg-emerald-500/90 text-white text-[9px] sm:text-xs px-1.5 py-0.5 backdrop-blur-xs hidden sm:inline-flex"
                          >
                            ATS Ready
                          </Badge>
                        )}
                        {aiMatch && (
                          <Badge variant="primary" className="bg-primary-600 text-white font-semibold text-[9px] sm:text-xs px-1.5 py-0.5">
                            {aiMatch.relevance}% Match
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Card Footer Details */}
                    <div className="p-2 sm:p-4 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-xs sm:text-base leading-tight truncate">
                          {template.name}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-2 hidden sm:block">
                          {template.description}
                        </p>
                        {aiMatch?.reason && (
                          <p className="text-[10px] sm:text-[11px] text-primary-600 dark:text-primary-400 font-medium italic truncate">
                            ✨ {aiMatch.reason}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 sm:pt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 mt-2 sm:mt-4 gap-1">
                        <Link
                          href={`/templates/${template.key}/preview`}
                          className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 truncate"
                        >
                          Preview
                        </Link>
                        <Button
                          size="sm"
                          variant="primary"
                          className="text-[11px] sm:text-xs px-2 sm:px-3 h-7 sm:h-8"
                          onClick={() => handleOpenTemplateStart(template)}
                        >
                          Use
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {hasMore && (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setVisibleCount((prev) => prev + 18)}
                >
                  Load More Templates ({filteredTemplates.length - displayedTemplates.length} remaining)
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setVisibleCount(filteredTemplates.length)}
                  className="text-xs text-slate-500"
                >
                  Show All {filteredTemplates.length}
                </Button>
              </div>
            )}
            </>
          )}
        </div>
      </div>

      {/* Non-Blocking Docked Bottom Row Bar */}
      <TemplateActionBar
        isOpen={Boolean(selectedForStart)}
        onCancel={() => setSelectedForStart(null)}
        template={selectedForStart}
        cvTitle={cvTitle}
        onTitleChange={setCvTitle}
        onContinue={handleConfirmTemplateStart}
        loading={creatingCv}
      />
    </div>
  );
}
