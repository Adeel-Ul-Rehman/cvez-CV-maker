'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { TemplatePreviewFrame } from '@/components/features/cv/template-preview-frame';
import { TemplateSwitcherModal } from '@/components/features/cv/template-switcher-modal';
import { apiClient } from '@/lib/api-client';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import {
  UploadCloud,
  FileText,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  RefreshCw,
  Image as ImageIcon,
  X,
  Briefcase,
} from 'lucide-react';

interface MissingSkillOption {
  name: string;
  importance: 'high' | 'medium';
  reason?: string | null;
}

interface TailorAnalysisResponse {
  provider: string;
  model: string;
  suggestedTitle: string;
  recommendedTemplate: {
    key: string;
    name: string;
    category: string;
    supportsPhoto: boolean;
    reason: string;
    defaultConfig?: any;
    layoutHints?: any;
  };
  matchEstimate: {
    currentScore: number;
    tailoredScore: number;
    summary: string;
  };
  parsed: {
    basics: {
      fullName: string;
      headline: string;
      email: string;
      phone: string;
      location: string;
      website: string;
      linkedin: string;
      summary: string;
      photoUrl: string;
    };
    sections: any[];
  };
  missingSkills: MissingSkillOption[];
  missingDetails: string[];
}

const ACCEPTED_EXT_REGEX = /\.(pdf|docx|png|jpg|jpeg|webp)$/i;
const MAX_SIZE_BYTES = 6 * 1024 * 1024;

export function TailorExistingCvPanel() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 1 Input State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [usePasteFallback, setUsePasteFallback] = useState(false);
  const [rawText, setRawText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [extraNotes, setExtraNotes] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  // Step 2 Review State
  const [analysis, setAnalysis] = useState<TailorAnalysisResponse | null>(null);
  const [cvTitle, setCvTitle] = useState('');
  const [basicsDraft, setBasicsDraft] = useState<TailorAnalysisResponse['parsed']['basics'] | null>(null);
  const [chosenTemplate, setChosenTemplate] = useState<TailorAnalysisResponse['recommendedTemplate'] | null>(null);
  const [selectedMissingSkills, setSelectedMissingSkills] = useState<Record<string, boolean>>({});
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleFilePicked = (file: File | null) => {
    setRejectionError(null);
    if (!file) return;

    if (!ACCEPTED_EXT_REGEX.test(file.name)) {
      const msg = 'Unsupported format. Please upload a .pdf, .docx Word file, or .png/.jpg/.webp CV image.';
      setRejectionError(msg);
      toastError('Unsupported file type', msg);
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      const msg = 'File exceeds 6 MB limit. Please upload a smaller PDF, Word file, or compressed image.';
      setRejectionError(msg);
      toastError('File too large', msg);
      return;
    }

    setSelectedFile(file);
    setUsePasteFallback(false);

    if (/\.(png|jpg|jpeg|webp)$/i.test(file.name)) {
      const url = URL.createObjectURL(file);
      setImagePreviewUrl(url);
    } else {
      setImagePreviewUrl(null);
    }
  };

  const handleClearFile = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedFile(null);
    setImagePreviewUrl(null);
    setRejectionError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setRejectionError(null);

    if (!selectedFile && rawText.trim().length < 40) {
      toastError('CV required', 'Upload your existing CV (.pdf, .docx, image) or paste your CV text.');
      return;
    }

    if (jobDescription.trim().length < 30) {
      toastError('Job Description required', 'Paste at least 30 characters of the job you are applying for.');
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      if (selectedFile && !usePasteFallback) {
        formData.append('file', selectedFile);
      } else {
        formData.append('rawText', rawText.trim());
      }
      formData.append('jobDescription', jobDescription.trim());
      if (extraNotes.trim()) {
        formData.append('extraNotes', extraNotes.trim());
      }

      const res = await apiClient<TailorAnalysisResponse>('/api/ai/tailor-from-cv', {
        method: 'POST',
        body: formData,
      });

      const payload = (res as any).data || res;
      setAnalysis(payload);
      setCvTitle(payload.suggestedTitle || 'Tailored CV');
      setBasicsDraft(payload.parsed.basics);
      setChosenTemplate(payload.recommendedTemplate);
      setSelectedMissingSkills({});
      toastSuccess('CV Verified & Tailored!', 'Review your tailored draft and create your CV below.');
    } catch (err: any) {
      const msg = err?.message || 'Could not analyze the uploaded CV.';
      if (err?.code === 'INVALID_CV_DOCUMENT' || err?.code === 'INVALID_FILE_SIGNATURE' || err?.code === 'UNSUPPORTED_FILE_TYPE') {
        setRejectionError(msg);
      }
      toastError('CV Verification Failed', msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const toggleMissingSkill = (name: string) => {
    setSelectedMissingSkills((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const handleCreateTailoredCv = async () => {
    if (!analysis || !basicsDraft || !chosenTemplate) return;
    if (!cvTitle.trim()) {
      toastError('CV Title required', 'Please enter a title for your tailored CV.');
      return;
    }

    setCreating(true);
    try {
      // Merge verified user-selected missing skills without duplicating existing ones
      const checkedExtras = Object.entries(selectedMissingSkills)
        .filter(([, checked]) => checked)
        .map(([name]) => name);

      const finalSections = analysis.parsed.sections.map((s) => ({ ...s, items: [...(s.items || [])] }));
      if (checkedExtras.length > 0) {
        let skillSec = finalSections.find((s) => s.type === 'skills');
        if (!skillSec) {
          skillSec = {
            id: `sec-skills-${Date.now()}`,
            type: 'skills',
            title: 'Skills',
            visible: true,
            items: [],
          };
          finalSections.push(skillSec);
        }
        const existingLower = new Set(skillSec.items.map((i: any) => String(i.name || '').toLowerCase()));
        for (const extraName of checkedExtras) {
          if (!existingLower.has(extraName.toLowerCase())) {
            skillSec.items.push({ name: extraName, level: null, description: null });
          }
        }
      }

      const res: any = await apiClient.post('/api/cv', {
        title: cvTitle.trim().slice(0, 100),
        templateKey: chosenTemplate.key,
        data: {
          basics: basicsDraft,
          sections: finalSections,
          meta: {
            wizardCompleted: true,
            wizardStep: 10,
          },
        },
        config: {
          wizardCompleted: true,
          wizardStep: 10,
        },
      });

      const createdCv = res?.cv || res?.data?.cv;
      if (!createdCv?.id) {
        throw new Error('Could not create CV record');
      }

      toastSuccess('Tailored CV Created!', 'Opening live editor for final tweaks & export.');
      router.push(`/cv/${createdCv.id}/editor`);
    } catch (err: any) {
      toastError('Could not save tailored CV', err?.message);
      setCreating(false);
    }
  };

  // STEP 2: REVIEW & CONFIRM VIEW
  if (analysis && basicsDraft && chosenTemplate) {
    const expSection = analysis.parsed.sections.find((s) => s.type === 'experience');
    const skillSection = analysis.parsed.sections.find((s) => s.type === 'skills');
    const eduSection = analysis.parsed.sections.find((s) => s.type === 'education');

    return (
      <div className="space-y-6">
        {/* Top Action Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
          <div className="flex items-start sm:items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Tailored CV Ready for Review
                </p>
                <Badge variant="success" className="text-xs font-bold">
                  Est. Fit: {analysis.matchEstimate.currentScore}% → {analysis.matchEstimate.tailoredScore}%
                </Badge>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {analysis.matchEstimate.summary}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setAnalysis(null)}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            className="self-start sm:self-center shrink-0"
          >
            Re-Upload File
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Recommended Template & Live Preview */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                    Recommended Template
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {chosenTemplate.name}
                  </h3>
                </div>
                <Badge variant="outline" className="text-[10px] shrink-0">
                  {chosenTemplate.category}
                </Badge>
              </div>

              <div className="relative aspect-[1/1.38] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white">
                <TemplatePreviewFrame templateKey={chosenTemplate.key} />
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {chosenTemplate.reason}
              </p>

              <Button
                type="button"
                variant="outline"
                size="sm"
                fullWidth
                onClick={() => setSwitcherOpen(true)}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Choose a Different Template
              </Button>
            </div>
          </div>

          {/* Right: Editable Fields + Missing Skills Checklist + Sections Summary */}
          <div className="lg:col-span-8 space-y-5">
            {analysis.missingDetails.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Details missing from uploaded file:</strong> {analysis.missingDetails.join(', ')}. Fill them below if you&apos;d like them on your CV.
                </div>
              </div>
            )}

            {/* Document Title + Basics */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                1. Confirm Tailored Profile &amp; Contact Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="CV Document Title"
                  value={cvTitle}
                  onChange={(e) => setCvTitle(e.target.value)}
                />
                <Input
                  label="Full Name"
                  value={basicsDraft.fullName}
                  onChange={(e) => setBasicsDraft({ ...basicsDraft, fullName: e.target.value })}
                />
                <Input
                  label="Tailored Headline"
                  value={basicsDraft.headline}
                  onChange={(e) => setBasicsDraft({ ...basicsDraft, headline: e.target.value })}
                />
                <Input
                  label="Location (City, Country)"
                  placeholder="e.g. Lahore, Pakistan"
                  value={basicsDraft.location}
                  onChange={(e) => setBasicsDraft({ ...basicsDraft, location: e.target.value })}
                />
                <Input
                  label="Email Address"
                  placeholder="you@example.com"
                  value={basicsDraft.email}
                  onChange={(e) => setBasicsDraft({ ...basicsDraft, email: e.target.value })}
                />
                <Input
                  label="Phone Number"
                  placeholder="+1 555 123 4567"
                  value={basicsDraft.phone}
                  onChange={(e) => setBasicsDraft({ ...basicsDraft, phone: e.target.value })}
                />
              </div>

              <Textarea
                label="Tailored Executive Summary"
                rows={3}
                value={basicsDraft.summary}
                onChange={(e) => setBasicsDraft({ ...basicsDraft, summary: e.target.value })}
              />
            </div>

            {/* 1-Tap Missing Job Skills Checklist (Strictly Truthful) */}
            {analysis.missingSkills.length > 0 && (
              <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    2. Job Requirements Missing From Your CV
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    We never add unverified skills automatically. Tap any skill below that you genuinely have experience with to include it:
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {analysis.missingSkills.map((ms) => {
                    const checked = Boolean(selectedMissingSkills[ms.name]);
                    return (
                      <button
                        key={ms.name}
                        type="button"
                        onClick={() => toggleMissingSkill(ms.name)}
                        title={ms.reason || undefined}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer',
                          checked
                            ? 'bg-primary-600 text-white border-primary-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-primary-400'
                        )}
                      >
                        {checked ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 text-slate-400" />}
                        <span>{ms.name}</span>
                        {ms.importance === 'high' && !checked && (
                          <span className="text-[10px] px-1 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                            Key
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tailored Sections Preview */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {analysis.missingSkills.length > 0 ? '3.' : '2.'} Extracted &amp; Tailored Experience Preview
                </h3>
                <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                  {expSection && <Badge variant="outline">{expSection.items?.length || 0} Roles</Badge>}
                  {eduSection && <Badge variant="outline">{eduSection.items?.length || 0} Education</Badge>}
                  {skillSection && <Badge variant="outline">{skillSection.items?.length || 0} Existing Skills</Badge>}
                </div>
              </div>

              {expSection && expSection.items?.length > 0 ? (
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {expSection.items.map((role: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          {role.role} <span className="font-normal text-slate-500">at {role.company}</span>
                        </p>
                        <span className="text-[11px] text-slate-400">
                          {role.startDate} – {role.current ? 'Present' : role.endDate || 'Present'}
                        </span>
                      </div>
                      {role.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                          {role.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No formal work history found in uploaded file — you can add roles or projects directly inside the Live Editor.
                </p>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  All sections, spacing, fonts, and bullet phrasing remain fully editable next.
                </span>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  loading={creating}
                  onClick={handleCreateTailoredCv}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Create Tailored CV &amp; Open Editor
                </Button>
              </div>
            </div>
          </div>
        </div>

        <TemplateSwitcherModal
          isOpen={switcherOpen}
          onClose={() => setSwitcherOpen(false)}
          currentTemplateKey={chosenTemplate.key}
          onSelectTemplate={(key, meta) => {
            setChosenTemplate({
              key,
              name: meta?.name || key,
              category: chosenTemplate.category,
              supportsPhoto: Boolean(meta?.supportsPhoto),
              reason: 'Manually selected for your tailored CV.',
              defaultConfig: meta?.defaultConfig,
              layoutHints: meta?.layoutHints,
            });
          }}
        />
      </div>
    );
  }

  // STEP 1: UPLOAD EXISTING CV + PASTE TARGET JOB DESCRIPTION
  return (
    <form onSubmit={handleAnalyze} className="space-y-6">
      {rejectionError && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-3 text-rose-800 dark:text-rose-200 animate-in fade-in">
          <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="font-bold">Invalid Document — Please Upload Your Actual CV / Resume</p>
            <p>{rejectionError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Upload Existing CV File or Paste */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-primary-600 text-white text-xs font-bold inline-flex items-center justify-center">
                  1
                </span>
                Upload Your Current CV
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports PDF, Word (.docx), or a clear CV image (.png, .jpg, .webp)
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setUsePasteFallback((v) => !v);
                setRejectionError(null);
              }}
              className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline shrink-0 cursor-pointer"
            >
              {usePasteFallback ? 'Upload file instead' : 'Or paste text'}
            </button>
          </div>

          {!usePasteFallback ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0] || null;
                handleFilePicked(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'relative rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all min-h-[210px] flex flex-col items-center justify-center gap-3',
                selectedFile
                  ? 'border-primary-500 bg-primary-50/40 dark:bg-primary-950/20'
                  : 'border-slate-300 dark:border-slate-700 hover:border-primary-400 bg-slate-50/60 dark:bg-slate-950/40'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp"
                onChange={(e) => handleFilePicked(e.target.files?.[0] || null)}
                className="hidden"
              />

              {selectedFile ? (
                <>
                  {imagePreviewUrl ? (
                    <img
                      src={imagePreviewUrl}
                      alt="Selected CV preview"
                      className="h-24 w-auto rounded-lg border border-slate-200 dark:border-slate-700 object-contain shadow-xs"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-2xl bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400 flex items-center justify-center">
                      <FileText className="h-6 w-6" />
                    </div>
                  )}
                  <div className="space-y-0.5 max-w-full px-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(selectedFile.size / 1024).toFixed(0)} KB · Ready for CV verification
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline mt-1 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Remove file
                  </button>
                </>
              ) : (
                <>
                  <div className="h-12 w-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-primary-600 dark:text-primary-400 flex items-center justify-center shadow-xs">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Tap to choose or drag your CV here
                    </p>
                    <p className="text-xs text-slate-500">
                      PDF, Word (.docx), or Photo/Screenshot of your CV · Max 6 MB
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1 text-[10px] text-slate-500">
                    <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-1">
                      <FileText className="h-3 w-3 text-rose-500" /> PDF
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-1">
                      <FileText className="h-3 w-3 text-blue-500" /> DOCX
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-1">
                      <ImageIcon className="h-3 w-3 text-emerald-500" /> PNG / JPG / WebP
                    </span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Textarea
              label="Paste Your Existing CV Text"
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your full resume text or LinkedIn summary + experience..."
            />
          )}

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Non-CV images or unrelated documents (selfies, receipts, random PDFs) are automatically detected and rejected.
          </p>
        </div>

        {/* Right: Target Job Description + Optional Notes */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-primary-600 text-white text-xs font-bold inline-flex items-center justify-center">
                2
              </span>
              Paste Target Job Description
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              We&apos;ll match the best template and tailor your headline, summary, and bullets for this role.
            </p>
          </div>

          <Textarea
            label="Job Description"
            rows={7}
            required
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job requirements, responsibilities, and qualifications here..."
          />

          <Input
            label="Additional Updates (Optional)"
            value={extraNotes}
            onChange={(e) => setExtraNotes(e.target.value)}
            placeholder="e.g. Relocated to Dubai, available immediately, focus on React & Next.js"
          />
        </div>
      </div>

      {/* Submit Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <p className="text-xs text-slate-500 flex items-center gap-1.5">
          <Briefcase className="h-3.5 w-3.5 text-primary-500 shrink-0" />
          <span>Strictly truthful tailoring — zero fabricated experience or fake skills.</span>
        </p>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={analyzing}
          leftIcon={analyzing ? undefined : <Sparkles className="h-4 w-4" />}
        >
          {analyzing ? 'Verifying CV & Tailoring...' : 'Verify CV & Generate Tailored Draft'}
        </Button>
      </div>

      {analyzing && (
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <Spinner size="sm" />
          <span>
            Verifying your CV document, matching the ideal template from 108+ designs, and tailoring bullets cleanly...
          </span>
        </div>
      )}
    </form>
  );
}

