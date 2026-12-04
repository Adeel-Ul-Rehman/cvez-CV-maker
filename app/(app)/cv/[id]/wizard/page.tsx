'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import { Modal } from '@/components/ui/modal';
import { ImproveBulletsModal } from '@/components/features/ai/improve-bullets-modal';
import { ImproveSummaryModal } from '@/components/features/ai/improve-summary-modal';
import { ImproveSkillsModal } from '@/components/features/ai/improve-skills-modal';
import { SuggestStrengthsModal } from '@/components/features/ai/suggest-strengths-modal';
import { PasteResumeModal, type ParsedResumePayload } from '@/components/features/ai/paste-resume-modal';
import { CvStrengthMeter } from '@/components/features/cv/cv-strength-meter';
import { BulletLibraryModal } from '@/components/features/cv/bullet-library-modal';
import { SkillsSectionEditor, InterestsSectionEditor } from '@/components/features/cv/skills-interests-editors';
import {
  ExperienceSectionEditor,
  EducationSectionEditor,
  ProjectsSectionEditor,
  CredentialsSectionEditor,
  LanguagesSectionEditor,
  StrengthsSectionEditor,
} from '@/components/features/cv/structured-section-editors';
import { buildCvContext } from '@/lib/ai/build-cv-context';
import type { SectionDisplayStyle } from '@/lib/cv/schema';
import { shareViaNativeSheet, sharePdfFileViaNativeSheet } from '@/lib/mobile-share';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import { CvPreviewFrame } from '@/components/features/cv/cv-preview-frame';
import { LiveCvCanvas } from '@/components/features/cv/live-cv-canvas';
import { CvDownloadDropdown, type CvDownloadFormat } from '@/components/features/cv/cv-download-dropdown';
import { defaultConfigFor } from '@/lib/cv/schema';
import { compressImageTo100KB } from '@/lib/image-compressor';
import { templateSupportsPhoto } from '@/templates/registry';
import {
  User,
  Briefcase,
  GraduationCap,
  Sparkles,
  Target,
  FolderGit2,
  Award,
  Globe2,
  Heart,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Check,
  Edit3,
  ExternalLink,
  Camera,
  UploadCloud,
  Eye,
  FileEdit,
  BookOpen,
  Share2,
} from 'lucide-react';

const STEPS = [
  { id: 1, name: 'Personal Basics', icon: User },
  { id: 2, name: 'Work Experience', icon: Briefcase },
  { id: 3, name: 'Education', icon: GraduationCap },
  { id: 4, name: 'Skills & Tools', icon: Sparkles },
  { id: 5, name: 'Strengths & Highlights', icon: Target, optional: true },
  { id: 6, name: 'Projects', icon: FolderGit2, optional: true },
  { id: 7, name: 'Certifications', icon: Award, optional: true },
  { id: 8, name: 'Languages', icon: Globe2, optional: true },
  { id: 9, name: 'Interests & Activities', icon: Heart, optional: true },
  { id: 10, name: 'Review & Finalize', icon: CheckCircle2 },
];

export default function CvWizardPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const stepQuery = searchParams.get('step');
  const cvId = params.id as string;

  const authUser = useAppSelector((state) => state.auth.user);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedStatus, setSavedStatus] = useState<'saved' | 'saving' | 'idle'>('idle');
  const [mobileTab, setMobileTab] = useState<'form' | 'preview'>('form');
  const [previewTimestamp, setPreviewTimestamp] = useState<number>(Date.now());
  const [downloadingFmt, setDownloadingFmt] = useState<string | null>(null);

  const handleWizardExport = async (fmt: CvDownloadFormat) => {
    setDownloadingFmt(fmt);
    try {
      await saveProgress();
      const blob = await apiClient.downloadBlob(`/api/cv/${cvId}/export/${fmt}`, 'POST');
      const filename = `${(cvTitle || 'resume').replace(/[^a-zA-Z0-9_-]/g, '_')}.${fmt}`;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toastSuccess(`Downloaded ${fmt.toUpperCase()}`, `Saved ${filename}`);
    } catch (err: any) {
      toastError('Download failed', err?.message || `Could not export ${fmt.toUpperCase()}.`);
    } finally {
      setDownloadingFmt(null);
    }
  };

  // Photo upload handler: accepts up to 600 KB and auto-compresses to < 100 KB
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    try {
      const { file: compressedFile, dataUrl, originalSizeKB, compressedSizeKB } =
        await compressImageTo100KB(rawFile);

      setBasics((prev) => ({ ...prev, photoUrl: dataUrl }));
      toastSuccess(
        'Profile picture added',
        originalSizeKB > 95
          ? `Optimized from ${originalSizeKB} KB to ${compressedSizeKB} KB`
          : undefined
      );

      try {
        const formData = new FormData();
        formData.append('file', compressedFile);
        const res = await fetch('/api/upload/photo', {
          method: 'POST',
          body: formData,
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.photoUrl) {
            setBasics((prev) => ({ ...prev, photoUrl: json.data.photoUrl }));
          }
        }
      } catch {
        // Base64 dataUrl is safely set as fallback
      }
    } catch (err: any) {
      toastError('Photo upload failed', err.message || 'Please select an image under 600 KB.');
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  // CV Data State
  const [cvTitle, setCvTitle] = useState('');
  const [templateKey, setTemplateKey] = useState('');
  const [loadedConfig, setLoadedConfig] = useState<any>(null);
  const [supportsPhoto, setSupportsPhoto] = useState(false);
  const [basics, setBasics] = useState({
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    summary: '',
    photoUrl: '',
  });

  const [experience, setExperience] = useState<any[]>([]);
  const [education, setEducation] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [strengths, setStrengths] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [certifications, setCertifications] = useState<any[]>([]);
  const [languages, setLanguages] = useState<any[]>([]);
  const [interests, setInterests] = useState<any[]>([]);
  const [customSections, setCustomSections] = useState<any[]>([]);
  const [displayStyles, setDisplayStyles] = useState<Record<string, SectionDisplayStyle>>({});
  const [sectionTitles, setSectionTitles] = useState<Record<string, string>>({});
  const [showSkillLevels, setShowSkillLevels] = useState(false);

  // AI Modals state
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [bulletsModalOpen, setBulletsModalOpen] = useState(false);
  const [activeExpIndex, setActiveExpIndex] = useState<number | null>(null);
  const [activeProjIndex, setActiveProjIndex] = useState<number | null>(null);
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const [strengthsModalOpen, setStrengthsModalOpen] = useState(false);
  const [bulletLibraryOpen, setBulletLibraryOpen] = useState(false);
  const [bulletLibraryTargetIndex, setBulletLibraryTargetIndex] = useState<number | null>(null);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);

  // Fetch CV initial data
  useEffect(() => {
    async function loadCv() {
      try {
        const res = await apiClient.get<{ cv: any }>(`/api/cv/${cvId}`);
        if (res.data?.cv) {
          const cv = res.data.cv;
          setCvTitle(cv.title || 'My CV');
          setTemplateKey(cv.template_key || '');
          setLoadedConfig(cv.config || null);
          setSupportsPhoto(
            cv.supportsPhoto !== undefined
              ? Boolean(cv.supportsPhoto)
              : templateSupportsPhoto(cv.template_key)
          );
          if (cv.data?.basics) {
            setBasics((prev) => ({
              ...prev,
              ...cv.data.basics,
              headline: cv.data.basics.headline || cv.data.basics.title || '',
            }));
          }
          if (cv.data?.sections) {
            const loadedStyles: Record<string, SectionDisplayStyle> = {};
            const loadedTitles: Record<string, string> = {};
            cv.data.sections.forEach((s: any) => {
              if (s?.type && s?.displayStyle) loadedStyles[s.type] = s.displayStyle;
              if (s?.type && s?.title) loadedTitles[s.type] = s.title;
            });
            setDisplayStyles(loadedStyles);
            setSectionTitles(loadedTitles);

            const expSec = cv.data.sections.find((s: any) => s.type === 'experience');
            if (expSec) setExperience(expSec.items || []);

            const eduSec = cv.data.sections.find((s: any) => s.type === 'education');
            if (eduSec) setEducation(eduSec.items || []);

            const skillSec = cv.data.sections.find((s: any) => s.type === 'skills');
            if (skillSec) {
              setSkills(skillSec.items || []);
              if (
                cv.config?.showSkillLevels !== undefined
                  ? Boolean(cv.config.showSkillLevels)
                  : (skillSec.items || []).some((sk: any) => Boolean(sk?.level))
              ) {
                setShowSkillLevels(true);
              }
            } else if (cv.config?.showSkillLevels) {
              setShowSkillLevels(true);
            }

            const strSec = cv.data.sections.find((s: any) => s.type === 'strengths' || (s.type === 'custom' && s.title?.toLowerCase().includes('strength')));
            if (strSec) setStrengths(strSec.items || []);

            const projSec = cv.data.sections.find((s: any) => s.type === 'projects');
            if (projSec) setProjects(projSec.items || []);

            const certSec = cv.data.sections.find((s: any) => s.type === 'certifications');
            if (certSec) setCertifications(certSec.items || []);

            const langSec = cv.data.sections.find((s: any) => s.type === 'languages');
            if (langSec) setLanguages(langSec.items || []);

            const intSec = cv.data.sections.find((s: any) => s.type === 'interests' || (s.type === 'custom' && s.title?.toLowerCase().includes('interest')));
            if (intSec) setInterests(intSec.items || []);

            const custom = cv.data.sections.filter((s: any) => s.type === 'custom' && !s.title?.toLowerCase().includes('strength') && !s.title?.toLowerCase().includes('interest'));
            if (custom.length > 0) setCustomSections(custom);
          } else if (cv.config?.showSkillLevels) {
            setShowSkillLevels(true);
          }

          // Restore exact step if specified via URL or saved progress
          const parsedQuery = stepQuery ? parseInt(stepQuery, 10) : null;
          const targetStep =
            parsedQuery && parsedQuery >= 1 && parsedQuery <= 10
              ? parsedQuery
              : cv.config?.wizardStep || cv.data?.meta?.wizardStep || 1;

          if (targetStep >= 1 && targetStep <= 10) {
            setCurrentStep(targetStep);
          }
        }
      } catch (err: any) {
        toastError('Failed to load CV', err.message);
      } finally {
        setLoading(false);
      }
    }
    loadCv();
  }, [cvId, stepQuery]);

  // Construct current sections array for saving
  const constructSectionsPayload = () => {
    const list: any[] = [];
    if (experience.length > 0) {
      list.push({
        id: 'experience-sec',
        type: 'experience',
        title: sectionTitles.experience || 'Work Experience',
        visible: true,
        displayStyle: displayStyles.experience || 'auto',
        items: experience,
      });
    }
    if (education.length > 0) {
      list.push({
        id: 'education-sec',
        type: 'education',
        title: sectionTitles.education || 'Education',
        visible: true,
        displayStyle: displayStyles.education || 'auto',
        items: education,
      });
    }
    if (skills.length > 0) {
      list.push({
        id: 'skills-sec',
        type: 'skills',
        title: sectionTitles.skills || 'Skills & Proficiencies',
        visible: true,
        displayStyle: displayStyles.skills || 'auto',
        items: skills,
      });
    }
    if (strengths.length > 0) {
      list.push({
        id: 'strengths-sec',
        type: 'strengths',
        title: sectionTitles.strengths || 'Key Strengths & Highlights',
        visible: true,
        displayStyle: displayStyles.strengths || 'auto',
        items: strengths,
      });
    }
    if (projects.length > 0) {
      list.push({
        id: 'projects-sec',
        type: 'projects',
        title: sectionTitles.projects || 'Projects & Initiatives',
        visible: true,
        displayStyle: displayStyles.projects || 'auto',
        items: projects,
      });
    }
    if (certifications.length > 0) {
      list.push({
        id: 'certifications-sec',
        type: 'certifications',
        title: sectionTitles.certifications || 'Certifications',
        visible: true,
        displayStyle: displayStyles.certifications || 'auto',
        items: certifications,
      });
    }
    if (languages.length > 0) {
      list.push({
        id: 'languages-sec',
        type: 'languages',
        title: sectionTitles.languages || 'Languages',
        visible: true,
        displayStyle: displayStyles.languages || 'auto',
        items: languages,
      });
    }
    if (interests.length > 0) {
      list.push({
        id: 'interests-sec',
        type: 'interests',
        title: sectionTitles.interests || 'Interests & Activities',
        visible: true,
        displayStyle: displayStyles.interests || 'auto',
        items: interests,
      });
    }
    customSections.forEach((cs, i) => {
      list.push({
        id: cs.id || `custom-${i}`,
        type: 'custom',
        title: cs.title || 'Additional Information',
        visible: true,
        displayStyle: cs.displayStyle || 'auto',
        items: cs.items || [],
      });
    });
    return list;
  };

  const handleApplyParsedResume = (parsed: ParsedResumePayload, mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      setBasics((prev) => ({
        ...prev,
        fullName: parsed.basics.fullName || prev.fullName,
        headline: parsed.basics.headline || '',
        email: parsed.basics.email || '',
        phone: parsed.basics.phone || '',
        location: parsed.basics.location || '',
        website: parsed.basics.website || '',
        linkedin: parsed.basics.linkedin || '',
        summary: parsed.basics.summary || '',
      }));
      setExperience(parsed.experience || []);
      setEducation(parsed.education || []);
      setSkills(parsed.skills || []);
      setProjects(parsed.projects || []);
      setCertifications(parsed.certifications || []);
      setLanguages(parsed.languages || []);
      setInterests(parsed.interests || []);
      toastSuccess('Draft replaced with extracted resume details!');
    } else {
      setBasics((prev) => ({
        ...prev,
        fullName: prev.fullName && prev.fullName !== 'Your Name' ? prev.fullName : parsed.basics.fullName || prev.fullName,
        headline: prev.headline || parsed.basics.headline || '',
        email: prev.email || parsed.basics.email || '',
        phone: prev.phone || parsed.basics.phone || '',
        location: prev.location || parsed.basics.location || '',
        website: prev.website || parsed.basics.website || '',
        linkedin: prev.linkedin || parsed.basics.linkedin || '',
        summary: prev.summary || parsed.basics.summary || '',
      }));
      if (parsed.experience?.length) setExperience((p) => [...p, ...parsed.experience]);
      if (parsed.education?.length) setEducation((p) => [...p, ...parsed.education]);
      if (parsed.skills?.length) {
        setSkills((prev) => {
          const seen = new Set(prev.map((s) => (s.name || '').toLowerCase()));
          const extra = parsed.skills.filter((s) => !seen.has((s.name || '').toLowerCase()));
          return [...prev, ...extra];
        });
      }
      if (parsed.projects?.length) setProjects((p) => [...p, ...parsed.projects]);
      if (parsed.certifications?.length) setCertifications((p) => [...p, ...parsed.certifications]);
      if (parsed.languages?.length) setLanguages((p) => [...p, ...parsed.languages]);
      if (parsed.interests?.length) setInterests((p) => [...p, ...parsed.interests]);
      toastSuccess('Extracted details merged into your CV!');
    }
  };

  const saveProgress = async (targetStep?: number, markCompleted?: boolean) => {
    setSaving(true);
    setSavedStatus('saving');
    const stepToSave = targetStep || currentStep;
    const isCompleted = markCompleted !== undefined ? markCompleted : stepToSave === 10;

    try {
      await apiClient.patch(`/api/cv/${cvId}`, {
        data: {
          basics,
          sections: constructSectionsPayload(),
          meta: {
            wizardStep: stepToSave,
            wizardCompleted: isCompleted,
          },
        },
        config: {
          wizardStep: stepToSave,
          wizardCompleted: isCompleted,
          showSkillLevels,
        },
      });
      setSavedStatus('saved');
      setTimeout(() => setSavedStatus('idle'), 2500);
      return true;
    } catch (err: any) {
      toastError('Save failed', err.message);
      setSavedStatus('idle');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleApplyBulletFromLibrary = (bulletText: string) => {
    if (bulletLibraryTargetIndex === null) return;
    const updated = [...experience];
    if (updated[bulletLibraryTargetIndex]) {
      const cur = updated[bulletLibraryTargetIndex].description || '';
      updated[bulletLibraryTargetIndex].description = cur
        ? `${cur}\n• ${bulletText}`
        : `• ${bulletText}`;
      setExperience(updated);
    }
  };

  const handleNext = async () => {
    if (currentStep === 1 && !basics.fullName.trim()) {
      toastError('Full name is required');
      return;
    }

    if (currentStep < STEPS.length) {
      const nextStep = currentStep + 1;
      const saved = await saveProgress(nextStep, false);
      if (saved) {
        setCurrentStep(nextStep);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      // Step 10 reached: Mark wizard as complete and open editor
      const saved = await saveProgress(10, true);
      if (saved) {
        toastSuccess('CV Setup Completed!', 'Opening Design & Preview studio.');
        router.push(`/cv/${cvId}/editor?tab=design`);
      }
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((s) => s - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-4">
        <Spinner size="lg" className="text-primary-600" />
        <p className="text-sm font-medium text-slate-500">Loading CV Wizard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 py-2 sm:py-4">
      {/* Top Header & Save Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="min-w-0">
          <span className="text-[11px] uppercase font-semibold tracking-[0.14em] text-primary-600 dark:text-primary-400">
            Step-by-Step Setup
          </span>
          <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display truncate">
            {cvTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {savedStatus === 'saving' && (
            <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
              <Spinner size="sm" /> Auto-saving...
            </span>
          )}
          {savedStatus === 'saved' && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
              <Check className="h-3.5 w-3.5 stroke-[3]" /> All changes saved
            </span>
          )}
          <CvStrengthMeter basics={basics} sections={constructSectionsPayload()} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={async () => {
              if (mobileTab === 'preview') {
                setMobileTab('form');
              } else {
                await saveProgress();
                setPreviewTimestamp(Date.now());
                setMobileTab('preview');
              }
            }}
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            className="bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm shadow-emerald-600/20 font-semibold"
          >
            {mobileTab === 'preview' ? 'Back to Form' : 'Quick Preview'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await saveProgress(currentStep, true);
              router.push(`/cv/${cvId}/editor`);
            }}
          >
            <span className="hidden sm:inline">Skip to Full Editor</span>
            <span className="sm:hidden">Full Editor</span>
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-slate-500 font-medium">
          <span>
            Step {currentStep} of {STEPS.length}: {STEPS[currentStep - 1].name}
          </span>
          <span>{Math.round((currentStep / STEPS.length) * 100)}% Completed</span>
        </div>
        <Progress value={(currentStep / STEPS.length) * 100} />
      </div>

      {/* Mobile Tab Toggle: Edit Form vs Live Preview */}
      <div className="flex lg:hidden p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 sticky top-16 z-20 backdrop-blur-md shadow-xs">
        <button
          type="button"
          onClick={() => setMobileTab('form')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === 'form'
              ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <FileEdit className="h-4 w-4" />
          <span>Edit Step ({currentStep}/{STEPS.length})</span>
        </button>

        <button
          type="button"
          onClick={async () => {
            await saveProgress();
            setPreviewTimestamp(Date.now());
            setMobileTab('preview');
          }}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === 'preview'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100'
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>Live Preview</span>
        </button>
      </div>

      {/* Live Preview Viewport (Mobile & Desktop Quick Preview) */}
      {mobileTab === 'preview' ? (
        <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMobileTab('form')}
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              className="text-xs"
            >
              Back to Form
            </Button>

            <CvDownloadDropdown
              variant="primary"
              size="sm"
              loadingFormat={downloadingFmt}
              onSelectFormat={handleWizardExport}
              className="text-xs"
            />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg">
            <div className="w-full bg-white rounded-xl overflow-hidden border border-slate-100 dark:border-slate-800">
              {templateKey ? (
                <LiveCvCanvas
                  templateKey={templateKey}
                  data={{ basics, sections: constructSectionsPayload() }}
                  config={{ ...(loadedConfig || defaultConfigFor(templateKey)), showSkillLevels }}
                  autoFitWidth={true}
                  showPageBreakGuide={true}
                />
              ) : (
                <div className="relative aspect-[1/1.414] w-full">
                  <CvPreviewFrame cvId={cvId} timestamp={previewTimestamp} title="CV Live Preview" />
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Horizontal Step Stepper */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {STEPS.map((step) => {
              const isCompleted = step.id < currentStep;
              const isCurrent = step.id === currentStep;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={async () => {
                    await saveProgress();
                    setCurrentStep(step.id);
                    setMobileTab('form');
                  }}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    isCurrent
                      ? 'bg-primary-600 text-white border-primary-600 shadow-xs'
                      : isCompleted
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {isCompleted ? <Check className="h-3 w-3 stroke-[3]" /> : <span>{step.id}.</span>}
                  <span>{step.name}</span>
                </button>
              );
            })}
          </div>

          {/* Main Wizard Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Step Indicator Sidebar (Desktop only) */}
            <div className="hidden lg:block lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-2">
              {STEPS.map((step) => {
                const Icon = step.icon;
                const isCompleted = step.id < currentStep;
                const isCurrent = step.id === currentStep;

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={async () => {
                      await saveProgress();
                      setCurrentStep(step.id);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-medium text-left transition-all ${
                      isCurrent
                        ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 font-semibold border-l-4 border-primary-600'
                        : isCompleted
                        ? 'text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div
                      className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600'
                          : isCurrent
                          ? 'bg-primary-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isCompleted ? <Check className="h-4 w-4 stroke-[3]" /> : <Icon className="h-3.5 w-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block truncate">{step.name}</span>
                      {step.optional && <span className="text-[10px] text-slate-400">Optional</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Step Form Content */}
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 overflow-hidden">
          {/* STEP 1: BASICS */}
          {currentStep === 1 && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Personal Details & Contact
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Your header &amp; contact details.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ai"
                  size="sm"
                  onClick={() => setPasteModalOpen(true)}
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  className="self-start sm:self-auto text-xs"
                >
                  Paste Old CV (AI Auto-Fill)
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name *"
                  placeholder="e.g. Alex Morgan"
                  value={basics.fullName}
                  onChange={(e) => setBasics({ ...basics, fullName: e.target.value })}
                />
                <Input
                  label="Job Title / Professional Headline"
                  placeholder="e.g. Full Stack Developer | Product Designer"
                  value={basics.headline || ''}
                  onChange={(e) => setBasics({ ...basics, headline: e.target.value })}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="alex.morgan@example.com"
                  value={basics.email || ''}
                  onChange={(e) => setBasics({ ...basics, email: e.target.value })}
                />
                <Input
                  label="Phone Number"
                  placeholder="+1 (555) 000-0000"
                  value={basics.phone || ''}
                  onChange={(e) => setBasics({ ...basics, phone: e.target.value })}
                />
                <Input
                  label="Location (City, Country)"
                  placeholder="New York, NY, USA"
                  value={basics.location || ''}
                  onChange={(e) => setBasics({ ...basics, location: e.target.value })}
                />
                <Input
                  label="Portfolio / Website URL"
                  placeholder="https://alexmorgan.dev"
                  value={basics.website || ''}
                  onChange={(e) => setBasics({ ...basics, website: e.target.value })}
                />
                <Input
                  label="LinkedIn Profile URL"
                  placeholder="https://linkedin.com/in/alexmorgan"
                  value={basics.linkedin || ''}
                  onChange={(e) => setBasics({ ...basics, linkedin: e.target.value })}
                  className="sm:col-span-2"
                />
              </div>

              {/* Profile Photo (Only shown for templates that support a profile image) */}
              {supportsPhoto && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Profile Picture (Optional)
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                    Up to 600 KB (Auto-optimized to &lt; 100 KB) · Optional
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Photo Preview / Placeholder */}
                  <div className="relative shrink-0">
                    <div className="w-16 h-16 rounded-full border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden flex items-center justify-center">
                      {basics.photoUrl ? (
                        <img
                          src={basics.photoUrl}
                          alt="Profile Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                      )}
                    </div>
                    {basics.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setBasics({ ...basics, photoUrl: '' })}
                        title="Remove picture"
                        className="absolute -top-1 -right-1 p-1 bg-rose-500 text-white rounded-full hover:bg-rose-600 shadow-sm transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5 text-center sm:text-left">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => photoInputRef.current?.click()}
                        leftIcon={<UploadCloud className="h-3.5 w-3.5 text-primary-600" />}
                        className="text-xs"
                      >
                        {basics.photoUrl ? 'Change Picture' : 'Upload Picture'}
                      </Button>

                      {authUser?.avatarUrl && authUser.avatarUrl !== basics.photoUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setBasics({ ...basics, photoUrl: authUser.avatarUrl || '' });
                            toastSuccess('Applied account avatar to CV');
                          }}
                          className="text-xs text-slate-600 dark:text-slate-400"
                        >
                          Use Account Avatar
                        </Button>
                      )}

                      {basics.photoUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setBasics({ ...basics, photoUrl: '' })}
                          className="text-xs text-rose-600 dark:text-rose-400"
                        >
                          Remove Picture
                        </Button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Optional headshot (auto-compressed).
                    </p>
                  </div>
                </div>
              </div>
              )}

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Professional Summary
                  </label>
                  <Button
                    type="button"
                    variant="ai"
                    size="sm"
                    onClick={() => setSummaryModalOpen(true)}
                    leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  >
                    AI Suggest Summary
                  </Button>
                </div>
                <Textarea
                  placeholder="Summarize your professional background, core accomplishments, and career focus..."
                  rows={4}
                  value={basics.summary || ''}
                  onChange={(e) => setBasics({ ...basics, summary: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* STEP 2: EXPERIENCE */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Work Experience
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Pick Bullets or Paragraph from the Format bar below.
                  </p>
                </div>
                <Input
                  placeholder="Section heading (Work Experience)"
                  value={sectionTitles.experience ?? 'Work Experience'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, experience: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <ExperienceSectionEditor
                items={experience}
                onChange={setExperience}
                displayStyle={displayStyles.experience}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, experience: s })}
                onOpenBulletLibrary={(idx) => {
                  setBulletLibraryTargetIndex(idx);
                  setBulletLibraryOpen(true);
                }}
                onOpenAiBullets={(idx) => {
                  setActiveProjIndex(null);
                  setActiveExpIndex(idx);
                  setBulletsModalOpen(true);
                }}
              />
            </div>
          )}

          {/* STEP 3: EDUCATION */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Education & Degrees
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Universities, colleges, schools, or diplomas.
                  </p>
                </div>
                <Input
                  placeholder="Section heading (Education)"
                  value={sectionTitles.education ?? 'Education'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, education: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <EducationSectionEditor
                items={education}
                onChange={setEducation}
                displayStyle={displayStyles.education}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, education: s })}
              />
            </div>
          )}

          {/* STEP 4: SKILLS */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Skills & Competencies
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Add skill tags or grouped categories.
                  </p>
                </div>
                <Input
                  placeholder="Section heading (Skills)"
                  value={sectionTitles.skills ?? 'Skills & Proficiencies'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, skills: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <SkillsSectionEditor
                items={skills}
                onChange={setSkills}
                displayStyle={displayStyles.skills}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, skills: s })}
                showSkillLevels={showSkillLevels}
                onToggleSkillLevels={setShowSkillLevels}
                headline={(basics as any).headline || experience[0]?.role || ''}
                onOpenAiModal={() => setSkillsModalOpen(true)}
              />
            </div>
          )}

          {/* STEP 5: STRENGTHS & HIGHLIGHTS (OPTIONAL) */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary-600" />
                    Key Strengths & Highlights
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Highlight key strengths and impact.
                  </p>
                </div>
                <Input
                  placeholder="Section heading"
                  value={sectionTitles.strengths ?? 'Key Strengths & Highlights'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, strengths: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <StrengthsSectionEditor
                items={strengths}
                onChange={setStrengths}
                displayStyle={displayStyles.strengths}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, strengths: s })}
                headline={(basics as any).headline || experience[0]?.role || ''}
                onOpenAiModal={() => setStrengthsModalOpen(true)}
              />
            </div>
          )}

          {/* STEP 6: PROJECTS (OPTIONAL) */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Projects & Initiatives
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Client work, portfolio builds, or research.
                  </p>
                </div>
                <Input
                  placeholder="Section heading"
                  value={sectionTitles.projects ?? 'Projects & Initiatives'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, projects: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <ProjectsSectionEditor
                items={projects}
                onChange={setProjects}
                displayStyle={displayStyles.projects}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, projects: s })}
                onOpenAiProjectBullets={(idx) => {
                  setActiveExpIndex(null);
                  setActiveProjIndex(idx);
                  setBulletsModalOpen(true);
                }}
              />
            </div>
          )}

          {/* STEP 7: CERTIFICATIONS (OPTIONAL) */}
          {currentStep === 7 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Certifications & Licenses
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Licenses, certificates, or credentials.
                  </p>
                </div>
                <Input
                  placeholder="Section heading"
                  value={sectionTitles.certifications ?? 'Certifications'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, certifications: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <CredentialsSectionEditor
                type="certifications"
                items={certifications}
                onChange={setCertifications}
                displayStyle={displayStyles.certifications}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, certifications: s })}
              />
            </div>
          )}

          {/* STEP 8: LANGUAGES (OPTIONAL) */}
          {currentStep === 8 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Languages
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Spoken and written language proficiencies.
                  </p>
                </div>
                <Input
                  placeholder="Section heading"
                  value={sectionTitles.languages ?? 'Languages'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, languages: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <LanguagesSectionEditor
                items={languages}
                onChange={setLanguages}
                displayStyle={displayStyles.languages}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, languages: s })}
              />
            </div>
          )}

          {/* STEP 9: INTERESTS & ACTIVITIES (OPTIONAL) */}
          {currentStep === 9 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Heart className="h-5 w-5 text-rose-500" />
                    Interests & Activities
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Add interests or short highlights.
                  </p>
                </div>
                <Input
                  placeholder="Section heading"
                  value={sectionTitles.interests ?? 'Interests & Activities'}
                  onChange={(e) => setSectionTitles({ ...sectionTitles, interests: e.target.value })}
                  className="sm:w-56 text-xs"
                />
              </div>

              <InterestsSectionEditor
                items={interests}
                onChange={setInterests}
                displayStyle={displayStyles.interests}
                onDisplayStyleChange={(s) => setDisplayStyles({ ...displayStyles, interests: s })}
                headline={(basics as any).headline || experience[0]?.role || ''}
              />
            </div>
          )}

          {/* STEP 10: REVIEW & FINALIZE */}
          {currentStep === 10 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                    Review & Verify Your Information
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Verify details below before opening Design &amp; Preview.
                  </p>
                </div>
              </div>

              {/* 1. Personal Basics Section */}
              <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <User className="h-4 w-4 text-primary-600 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                      Personal Basics
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(1)}
                    leftIcon={<Edit3 className="h-3 w-3" />}
                    className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                  >
                    Edit<span className="hidden sm:inline">&nbsp;Basics</span>
                  </Button>
                </div>

                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  {basics.photoUrl && (
                    <div className="w-14 h-14 rounded-full border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden shrink-0 shadow-xs">
                      <img
                        src={basics.photoUrl}
                        alt={basics.fullName || 'Candidate Photo'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="space-y-1 min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                      {basics.fullName || 'Candidate Name'}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 break-words">
                      {[basics.email, basics.phone, basics.location].filter(Boolean).join(' • ')}
                    </p>
                    {(basics.website || basics.linkedin) && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-primary-600 dark:text-primary-400 pt-1 break-all">
                        {basics.website && <span>{basics.website}</span>}
                        {basics.linkedin && <span>{basics.linkedin}</span>}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase text-slate-500">
                      Professional Summary:
                    </span>
                    <Button
                      variant="ai"
                      size="sm"
                      onClick={() => setSummaryModalOpen(true)}
                      leftIcon={<Sparkles className="h-3 w-3" />}
                      className="h-7 text-xs px-2.5 font-semibold shrink-0"
                    >
                      {basics.summary ? 'AI Refine Summary' : 'AI Generate Summary'}
                    </Button>
                  </div>
                  {basics.summary ? (
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic break-words">
                      &quot;{basics.summary}&quot;
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      No summary yet — click AI Generate Summary above.
                    </p>
                  )}
                </div>
              </div>

              {/* 2. Work Experience */}
              <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Briefcase className="h-4 w-4 text-primary-600 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                      Work Experience
                    </span>
                    <Badge variant="outline" size="sm" className="font-medium shrink-0">
                      {experience.length} <span className="hidden sm:inline">&nbsp;{experience.length === 1 ? 'Role' : 'Roles'}</span>
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(2)}
                    leftIcon={<Edit3 className="h-3 w-3" />}
                    className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                  >
                    Edit<span className="hidden sm:inline">&nbsp;Experience</span>
                  </Button>
                </div>

                {experience.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No work experience added yet.</p>
                ) : (
                  <div className="space-y-3">
                    {experience.map((exp: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 space-y-1.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                            {exp.role || 'Role'} <span className="text-primary-600 dark:text-primary-400 font-normal">at {exp.company || 'Company'}</span>
                          </h4>
                          <span className="text-[11px] text-slate-500 font-medium shrink-0">
                            {[exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' — ')}
                            {exp.location && ` • ${exp.location}`}
                          </span>
                        </div>
                        {exp.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed break-words">
                            {exp.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Education */}
              <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <GraduationCap className="h-4 w-4 text-primary-600 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                      Education
                    </span>
                    <Badge variant="outline" size="sm" className="font-medium shrink-0">
                      {education.length} <span className="hidden sm:inline">&nbsp;{education.length === 1 ? 'Degree' : 'Degrees'}</span>
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(3)}
                    leftIcon={<Edit3 className="h-3 w-3" />}
                    className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                  >
                    Edit<span className="hidden sm:inline">&nbsp;Education</span>
                  </Button>
                </div>

                {education.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No education added yet.</p>
                ) : (
                  <div className="space-y-3">
                    {education.map((edu: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 space-y-1"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                            {[edu.degree, edu.field || edu.fieldOfStudy].filter(Boolean).join(' in ') || 'Degree'}
                            {edu.institution && (
                              <span className="text-slate-500 font-normal">, {edu.institution}</span>
                            )}
                          </h4>
                          <span className="text-[11px] text-slate-500 font-medium shrink-0">
                            {[edu.startDate, edu.endDate].filter(Boolean).join(' — ')}
                            {edu.gpa && ` • GPA: ${edu.gpa}`}
                          </span>
                        </div>
                        {edu.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed break-words">
                            {edu.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Skills & Tools */}
              <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Sparkles className="h-4 w-4 text-primary-600 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                      Skills &amp; Proficiencies
                    </span>
                    <Badge variant="outline" size="sm" className="font-medium shrink-0">
                      {skills.length} <span className="hidden sm:inline">&nbsp;{skills.length === 1 ? 'Skill' : 'Skills'}</span>
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(4)}
                    leftIcon={<Edit3 className="h-3 w-3" />}
                    className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                  >
                    Edit<span className="hidden sm:inline">&nbsp;Skills</span>
                  </Button>
                </div>

                {skills.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No skills added yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {skills.map((skill: any, idx: number) => {
                      const name = typeof skill === 'string' ? skill : skill.name;
                      const level = typeof skill === 'object' ? skill.level : null;
                      const desc = typeof skill === 'object' ? skill.description : '';
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 shadow-sm max-w-full break-words"
                        >
                          <span>{name}{desc ? `: ${desc}` : ''}</span>
                          {showSkillLevels && level && <span className="text-[10px] text-slate-400 shrink-0">({level})</span>}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Strengths Review Card */}
              {strengths.length > 0 && (
                <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Target className="h-4 w-4 text-primary-600 shrink-0" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                        Key Strengths
                      </span>
                      <Badge variant="outline" size="sm" className="font-medium shrink-0">
                        {strengths.length}
                      </Badge>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentStep(5)}
                      leftIcon={<Edit3 className="h-3 w-3" />}
                      className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                    >
                      Edit<span className="hidden sm:inline">&nbsp;Strengths</span>
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {strengths.map((str: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 space-y-1"
                      >
                        <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 break-words">
                          {str.title || 'Strength'}
                        </h4>
                        {str.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed break-words">
                            {str.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Optional Additions: Projects, Certs, Languages, Interests */}
              {(projects.length > 0 || certifications.length > 0 || languages.length > 0 || interests.length > 0) && (
                <div className="space-y-4">
                  {/* Projects */}
                  {projects.length > 0 && (
                    <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <FolderGit2 className="h-4 w-4 text-primary-600 shrink-0" />
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                            Projects
                          </span>
                          <Badge variant="outline" size="sm" className="font-medium shrink-0">
                            {projects.length}
                          </Badge>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentStep(6)}
                          leftIcon={<Edit3 className="h-3 w-3" />}
                          className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                        >
                          Edit<span className="hidden sm:inline">&nbsp;Projects</span>
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {projects.map((p: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words min-w-0">
                                {p.name || 'Project'} {p.role && <span className="text-slate-500 font-normal">({p.role})</span>}
                              </h4>
                              {p.url && (
                                <a
                                  href={p.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-primary-600 hover:underline inline-flex items-center gap-0.5 shrink-0"
                                >
                                  Link <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                            {p.description && (
                              <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed break-words">
                                {p.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certifications */}
                  {certifications.length > 0 && (
                    <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Award className="h-4 w-4 text-primary-600 shrink-0" />
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                            Certifications
                          </span>
                          <Badge variant="outline" size="sm" className="font-medium shrink-0">
                            {certifications.length}
                          </Badge>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentStep(7)}
                          leftIcon={<Edit3 className="h-3 w-3" />}
                          className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                        >
                          Edit<span className="hidden sm:inline">&nbsp;Certs</span>
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {certifications.map((c: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80"
                          >
                            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 break-words">
                              {c.name || 'Certification'}
                            </h4>
                            <p className="text-[11px] text-slate-500 break-words">
                              {[c.issuer, c.issueDate || c.date].filter(Boolean).join(' • ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Languages */}
                  {languages.length > 0 && (
                    <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Globe2 className="h-4 w-4 text-primary-600 shrink-0" />
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                            Languages
                          </span>
                          <Badge variant="outline" size="sm" className="font-medium shrink-0">
                            {languages.length}
                          </Badge>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentStep(8)}
                          leftIcon={<Edit3 className="h-3 w-3" />}
                          className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                        >
                          Edit<span className="hidden sm:inline">&nbsp;Languages</span>
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {languages.map((l: any, idx: number) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 shadow-sm"
                          >
                            {l.name || l.language}
                            {l.proficiency && (
                              <span className="text-[10px] text-slate-400 capitalize">({l.proficiency})</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Interests */}
                  {interests.length > 0 && (
                    <div className="p-3.5 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 overflow-hidden">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800/70">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Heart className="h-4 w-4 text-rose-500 shrink-0" />
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                            Interests
                          </span>
                          <Badge variant="outline" size="sm" className="font-medium shrink-0">
                            {interests.length}
                          </Badge>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentStep(9)}
                          leftIcon={<Edit3 className="h-3 w-3" />}
                          className="h-7 px-2.5 text-[11px] font-semibold shrink-0 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800/80 bg-white dark:bg-slate-900 hover:bg-primary-50 dark:hover:bg-primary-950/50"
                        >
                          Edit<span className="hidden sm:inline">&nbsp;Interests</span>
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {interests.map((it: any, idx: number) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 shadow-sm max-w-full break-words"
                          >
                            {it.name}
                            {it.description && (
                              <span className="text-[10px] text-slate-400">({it.description})</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Navigation Action Buttons */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            {/* Mobile Layout: 2-row layout so Next Step NEVER overflows */}
            <div className="sm:hidden space-y-2.5">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={handlePrev}
                  disabled={currentStep === 1 || saving}
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  className="flex-1 text-xs"
                >
                  Previous
                </Button>
                <Button
                  variant="primary"
                  onClick={handleNext}
                  loading={saving}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  className="flex-1 text-xs font-bold"
                >
                  {currentStep === 10 ? 'Finish & Open' : 'Next Step'}
                </Button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={async () => {
                    await saveProgress();
                    setPreviewTimestamp(Date.now());
                    setMobileTab('preview');
                  }}
                  className="text-xs h-8 px-3 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-sm shadow-emerald-600/20"
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                >
                  Quick Preview
                </Button>

                {STEPS[currentStep - 1].optional && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await saveProgress();
                      setCurrentStep((s) => s + 1);
                    }}
                    className="text-xs text-slate-500 h-8 px-2"
                  >
                    Skip for now →
                  </Button>
                )}
              </div>
            </div>

            {/* Desktop Layout: Clean single-row */}
            <div className="hidden sm:flex items-center justify-between gap-4">
              <Button
                variant="outline"
                onClick={handlePrev}
                disabled={currentStep === 1 || saving}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Previous
              </Button>

              <div className="flex items-center gap-3">
                {STEPS[currentStep - 1].optional && (
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await saveProgress();
                      setCurrentStep((s) => s + 1);
                    }}
                  >
                    Skip for now
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={handleNext}
                  loading={saving}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  {currentStep === 10 ? 'Finish & Open Editor' : 'Next Step'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      </>
      )}

      {/* AI Modals with Full CV & Template Context */}
      {(() => {
        const fullCtx = buildCvContext({
          basics,
          sections: constructSectionsPayload(),
          templateKey,
        });
        const activeExp = activeExpIndex !== null ? experience[activeExpIndex] : null;
        const activeProj = activeProjIndex !== null ? projects[activeProjIndex] : null;

        return (
          <>
            <PasteResumeModal
              isOpen={pasteModalOpen}
              onClose={() => setPasteModalOpen(false)}
              templateKey={templateKey}
              onApply={handleApplyParsedResume}
            />

            <ImproveSummaryModal
              isOpen={summaryModalOpen}
              onClose={() => setSummaryModalOpen(false)}
              currentSummary={basics.summary || ''}
              cvContext={fullCtx}
              onApply={(text) => setBasics({ ...basics, summary: text })}
            />

            <ImproveBulletsModal
              isOpen={bulletsModalOpen}
              onClose={() => {
                setBulletsModalOpen(false);
                setActiveExpIndex(null);
                setActiveProjIndex(null);
              }}
              currentDescription={
                activeProj ? activeProj.description || '' : activeExp?.description || ''
              }
              role={activeProj ? activeProj.name : activeExp?.role || ''}
              company={activeProj ? 'Project' : activeExp?.company || ''}
              cvContext={fullCtx}
              onApply={(bullet) => {
                if (activeProjIndex !== null && projects[activeProjIndex]) {
                  const updated = [...projects];
                  const cur = updated[activeProjIndex].description || '';
                  updated[activeProjIndex].description = cur ? `${cur}\n• ${bullet}` : `• ${bullet}`;
                  setProjects(updated);
                } else if (activeExpIndex !== null && experience[activeExpIndex]) {
                  const updated = [...experience];
                  const cur = updated[activeExpIndex].description || '';
                  updated[activeExpIndex].description = cur ? `${cur}\n• ${bullet}` : `• ${bullet}`;
                  setExperience(updated);
                }
              }}
            />

            <ImproveSkillsModal
              isOpen={skillsModalOpen}
              onClose={() => setSkillsModalOpen(false)}
              currentSkills={skills.map((s) => s.name)}
              cvContext={fullCtx}
              onAddSkill={(skill) => {
                if (!skills.some((s) => s.name.toLowerCase() === skill.name.toLowerCase())) {
                  setSkills([
                    ...skills,
                    { name: skill.name, level: showSkillLevels ? skill.level || 'intermediate' : null },
                  ]);
                }
              }}
            />

            <SuggestStrengthsModal
              isOpen={strengthsModalOpen}
              onClose={() => setStrengthsModalOpen(false)}
              currentStrengths={strengths.map((s) => s.title || s.name || '')}
              cvContext={fullCtx}
              onAddStrength={(item) => {
                if (!strengths.some((s) => (s.title || s.name) === item.title)) {
                  setStrengths([...strengths, item]);
                }
              }}
            />
          </>
        );
      })()}

      <BulletLibraryModal
        isOpen={bulletLibraryOpen}
        onClose={() => {
          setBulletLibraryOpen(false);
          setBulletLibraryTargetIndex(null);
        }}
        defaultRole={
          bulletLibraryTargetIndex !== null && experience[bulletLibraryTargetIndex]
            ? experience[bulletLibraryTargetIndex].role
            : (basics as any).headline || ''
        }
        onSelectBullet={handleApplyBulletFromLibrary}
      />
    </div>
  );
}
