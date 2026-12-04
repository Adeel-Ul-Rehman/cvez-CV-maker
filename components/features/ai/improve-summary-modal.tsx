'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import { Sparkles, Check, Layers } from 'lucide-react';
import { CvContext } from '@/lib/schemas/ai';

interface Suggestion {
  text: string;
  style: 'professional' | 'concise' | 'achievement-focused';
}

interface ImproveSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSummary: string;
  cvContext?: CvContext | null;
  onApply: (text: string) => void;
}

const STYLE_LABELS: Record<Suggestion['style'], { label: string; variant: 'primary' | 'info' | 'success' }> = {
  professional: { label: 'Professional', variant: 'primary' },
  concise: { label: 'Concise', variant: 'info' },
  'achievement-focused': { label: 'Achievement-Focused', variant: 'success' },
};

export function ImproveSummaryModal({
  isOpen,
  onClose,
  currentSummary,
  cvContext,
  onApply,
}: ImproveSummaryModalProps) {
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  React.useEffect(() => {
    if (isOpen && !jobTitle && cvContext?.headline) {
      setJobTitle(cvContext.headline);
    }
  }, [isOpen, cvContext?.headline, jobTitle]);

  const contextItems = [
    cvContext?.experiences?.length ? `${cvContext.experiences.length} Role${cvContext.experiences.length > 1 ? 's' : ''}` : '',
    cvContext?.education?.length ? `${cvContext.education.length} Degree${cvContext.education.length > 1 ? 's' : ''}` : '',
    cvContext?.skills?.length ? `${cvContext.skills.length} Skill${cvContext.skills.length > 1 ? 's' : ''}` : '',
  ].filter(Boolean);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await apiClient.post<{
        suggestions: Suggestion[];
        provider: string;
        model: string;
      }>('/api/ai/improve-summary', {
        currentSummary: currentSummary || undefined,
        jobTitle: jobTitle.trim() || undefined,
        jobDescription: jobDescription.trim() || undefined,
        cvContext: cvContext || undefined,
      });

      if (res.data?.suggestions) {
        setSuggestions(res.data.suggestions);
        toastSuccess('Summary options ready', 'Select one below to apply.');
      }
    } catch (err: any) {
      toastError(err.message || 'Failed to generate suggestions');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (text: string) => {
    onApply(text);
    toastSuccess('Summary updated');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="AI Improve Summary"
      description="Generate or refine your CV summary."
      size="lg"
    >
      <div className="space-y-4">
        {contextItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-primary-600 dark:text-primary-400">
              <Layers className="h-3.5 w-3.5" />
              Using your CV:
            </span>
            {contextItems.map((item) => (
              <Badge key={item} variant="outline" size="sm">
                {item}
              </Badge>
            ))}
          </div>
        )}

        <div className="space-y-3">
          <Input
            label="Target Role (Optional)"
            placeholder="e.g. Full Stack Developer"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
          />
          <Textarea
            label="Job Details (Optional)"
            placeholder="Paste key requirements to tailor keywords..."
            rows={2}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
        </div>

        <Button
          variant="ai"
          size="md"
          fullWidth
          onClick={handleGenerate}
          loading={loading}
          leftIcon={<Sparkles className="h-4 w-4" />}
        >
          {suggestions.length > 0 ? 'Regenerate Summary Options' : 'Generate Summary Options'}
        </Button>

        {loading && (
          <div className="py-8 px-4 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <Spinner size="md" className="mx-auto text-violet-600" />
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              Writing summary options...
            </p>
          </div>
        )}

        {!loading && suggestions.length > 0 && (
          <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Choose an Option
            </h4>
            <div className="space-y-2.5">
              {suggestions.map((item, idx) => {
                const styleMeta = STYLE_LABELS[item.style] || { label: item.style, variant: 'primary' as const };
                return (
                  <div
                    key={idx}
                    className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 hover:border-violet-400 transition-all space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={styleMeta.variant} size="sm">
                        {styleMeta.label}
                      </Badge>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleSelect(item.text)}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                        className="h-7 px-3 text-xs shrink-0"
                      >
                        Apply
                      </Button>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
