'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import { FileText, Sparkles, CheckCircle2 } from 'lucide-react';

export interface ParsedResumePayload {
  basics: {
    fullName: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    linkedin: string;
    summary: string;
  };
  experience: any[];
  education: any[];
  skills: any[];
  projects: any[];
  certifications: any[];
  languages: any[];
  interests: any[];
}

interface PasteResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateKey?: string;
  onApply: (parsed: ParsedResumePayload, mode: 'merge' | 'replace') => void;
}

export function PasteResumeModal({
  isOpen,
  onClose,
  templateKey,
  onApply,
}: PasteResumeModalProps) {
  const [rawText, setRawText] = useState('');
  const [applyMode, setApplyMode] = useState<'merge' | 'replace'>('merge');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<ParsedResumePayload | null>(null);

  const handleExtract = async () => {
    if (rawText.trim().length < 30) {
      toastError('Please paste at least a short bio or resume snippet (30+ characters).');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.post<{ parsed: ParsedResumePayload; provider: string }>(
        '/api/ai/parse-resume',
        {
          rawText: rawText.trim(),
          templateKey: templateKey || undefined,
        }
      );
      if (res.data?.parsed) {
        setPreview(res.data.parsed);
        toastSuccess('Resume text extracted!', 'Review the summary below and tap Apply.');
      }
    } catch (err: any) {
      toastError(err.message || 'Could not extract resume text');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmApply = () => {
    if (!preview) return;
    onApply(preview, applyMode);
    setPreview(null);
    setRawText('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Paste Existing Resume or Bio (AI Auto-Fill)"
      description="Paste text from an old CV, LinkedIn profile, or portfolio to auto-fill all sections in seconds."
      size="lg"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-primary-600" />
              Paste Your Resume / LinkedIn Text
            </label>
            <span className="text-slate-400">{rawText.length}/15000</span>
          </div>
          <Textarea
            rows={7}
            placeholder="Paste your full resume, LinkedIn 'About' + 'Experience', or raw career notes here..."
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value.slice(0, 15000));
              if (preview) setPreview(null);
            }}
          />
        </div>

        {/* Merge vs Replace choice */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            How should extracted data be applied?
          </span>
          <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setApplyMode('merge')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                applyMode === 'merge'
                  ? 'bg-white dark:bg-slate-950 text-primary-600 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Fill Missing / Append
            </button>
            <button
              type="button"
              onClick={() => setApplyMode('replace')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                applyMode === 'replace'
                  ? 'bg-white dark:bg-slate-950 text-rose-600 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Replace Draft
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="primary"
            onClick={handleExtract}
            loading={loading}
            disabled={rawText.trim().length < 30}
            leftIcon={<Sparkles className="h-4 w-4" />}
          >
            {preview ? 'Re-Extract Text' : 'Extract & Auto-Fill'}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose} size="sm">
            Cancel
          </Button>
        </div>

        {loading && (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-center space-y-2">
            <Spinner size="md" className="mx-auto text-primary-600" />
            <p className="text-xs text-slate-500">
              AI is organizing your experience, education, skills, and projects...
            </p>
          </div>
        )}

        {preview && !loading && (
          <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/20 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
              <CheckCircle2 className="h-4 w-4" />
              Ready to Import
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800">
                <div className="text-slate-400">Name &amp; Title</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {preview.basics.fullName || 'Not found'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800">
                <div className="text-slate-400">Experience</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {preview.experience.length} role(s)
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800">
                <div className="text-slate-400">Education</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {preview.education.length} degree(s)
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800">
                <div className="text-slate-400">Skills &amp; Extra</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                  {preview.skills.length} skills · {preview.projects.length} proj
                </div>
              </div>
            </div>
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={handleConfirmApply}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Apply Extracted Data to My CV
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

