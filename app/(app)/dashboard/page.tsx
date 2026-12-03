'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
import { api, apiClient, ApiError, triggerBlobDownload } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { toastSuccess, toastError, toastInfo } from '@/components/ui/toast';
import { formatDate } from '@/lib/utils';
import { CvPreviewFrame } from '@/components/features/cv/cv-preview-frame';
import { ShareCvModal } from '@/components/features/cv/share-cv-modal';
import { shareViaNativeSheet, sharePdfFileViaNativeSheet } from '@/lib/mobile-share';
import {
  PlusCircle,
  FileText,
  Copy,
  Share2,
  Download,
  Trash2,
  Edit3,
  CheckCircle,
  Calendar,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  MoreVertical,
  Sparkles,
  Briefcase,
  ArrowRight,
  X,
} from 'lucide-react';

interface CvItem {
  id: string;
  title: string;
  template_key: string;
  is_public: boolean;
  public_slug?: string | null;
  config?: Record<string, any>;
  data?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [cvs, setCvs] = useState<CvItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<CvItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [activeDownloadMenu, setActiveDownloadMenu] = useState<string | null>(null);
  const [mobileSheetCv, setMobileSheetCv] = useState<CvItem | null>(null);
  const [shareTarget, setShareTarget] = useState<CvItem | null>(null);
  const [jobPrefs, setJobPrefs] = useState<{ enabled: boolean; activeCvId: string | null } | null>(null);
  const [matchedJobCount, setMatchedJobCount] = useState(0);
  const [togglingJobs, setTogglingJobs] = useState(false);

  const fetchCvs = async () => {
    try {
      const data = await api.get<{ cvs: CvItem[] }>('/api/cvs');
      setCvs(data?.cvs || []);
    } catch (err: any) {
      toastError('Could not load CVs', err?.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchJobBannerState = async () => {
    try {
      const res = await api.get<{
        preferences: { enabled: boolean; activeCvId: string | null };
        counts: { total: number };
      }>('/api/jobs');
      setJobPrefs(res.preferences);
      setMatchedJobCount(Number(res.counts?.total || 0));
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    fetchCvs();
    fetchJobBannerState();
  }, []);

  const handleQuickToggleJobs = async () => {
    if (!jobPrefs) return;
    setTogglingJobs(true);
    try {
      const nextEnabled = !jobPrefs.enabled;
      const res = await api.patch<{
        preferences: { enabled: boolean; activeCvId: string | null };
        syncSummary?: { newCount: number } | null;
      }>('/api/jobs/preferences', { enabled: nextEnabled });
      setJobPrefs(res.preferences);
      toastSuccess(
        nextEnabled ? 'Job Matcher Enabled' : 'Job Matcher Paused',
        res.syncSummary?.newCount ? `Found ${res.syncSummary.newCount} matching jobs!` : undefined
      );
      window.dispatchEvent(new Event('cvez:notifications-updated'));
      fetchJobBannerState();
    } catch (err: any) {
      toastError('Could not update job alerts', err?.message);
    } finally {
      setTogglingJobs(false);
    }
  };

  const handleDuplicate = async (cv: CvItem) => {
    if (cvs.length >= 5) {
      toastError('Quota reached', 'You have reached the 5 CV limit.');
      return;
    }

    try {
      await api.post(`/api/cv/${cv.id}/duplicate`);
      toastSuccess('CV Duplicated', `Created a copy of ${cv.title}`);
      fetchCvs();
    } catch (err: any) {
      toastError('Duplication failed', err?.message);
    }
  };

  const handleShareCv = async (cv: CvItem) => {
    try {
      if (!cv.is_public || !cv.public_slug) {
        const res = await apiClient.post<{ is_public: boolean; public_slug: string }>(
          `/api/cv/${cv.id}/share`
        );
        const slug = res.public_slug || res.data?.public_slug || null;
        const updatedCv: CvItem = { ...cv, is_public: true, public_slug: slug };
        setCvs((prev) => prev.map((item) => (item.id === cv.id ? updatedCv : item)));
        setShareTarget(updatedCv);
        toastSuccess('Public live link ready', 'Anyone with the link can view & download your CV.');
      } else {
        setShareTarget(cv);
      }
    } catch (err: any) {
      toastError('Could not enable public link', err?.message || 'Please try again.');
    }
  };

  const handleExportDownload = async (cvId: string, format: 'pdf' | 'docx' | 'png' | 'jpg', title: string) => {
    setDownloadingId(cvId);
    setActiveDownloadMenu(null);
    try {
      const blob = await apiClient.downloadBlob(`/api/cv/${cvId}/export/${format}`, 'POST');
      triggerBlobDownload(blob, `${(title || 'resume').replace(/[^a-zA-Z0-9_-]/g, '_')}.${format}`);
      toastSuccess('Download complete', `Exported ${title} as .${format}`);
    } catch (err: any) {
      toastError('Export failed', err?.message || 'Could not generate document.');
    } finally {
      setDownloadingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      await api.delete(`/api/cv/${deleteTarget.id}`);
      toastSuccess('CV Deleted', `${deleteTarget.title} was removed.`);
      setDeleteTarget(null);
      fetchCvs();
    } catch (err: any) {
      toastError('Delete failed', err?.message);
    } finally {
      setDeleting(false);
    }
  };

  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const isAtLimit = cvs.length >= 5;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* GREETING & HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your resumes, optimize with AI, and stream downloads.
          </p>
        </div>

        <div>
          {isAtLimit ? (
            <div className="relative group">
              <Button variant="primary" disabled leftIcon={<PlusCircle className="h-4 w-4" />}>
                New CV
              </Button>
              <div className="absolute right-0 top-full mt-2 hidden group-hover:block w-64 p-2 bg-slate-900 text-white text-xs rounded-lg shadow-lg z-20">
                You've reached the 5 CV limit. Delete a CV to create a new one.
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/cv/new?mode=tailor">
                <Button variant="outline" size="sm" leftIcon={<Sparkles className="h-4 w-4 text-primary-600" />}>
                  Import &amp; Tailor
                </Button>
              </Link>
              <Link href="/cv/new">
                <Button variant="primary" size="sm" leftIcon={<PlusCircle className="h-4 w-4" />}>
                  New CV
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* 5-CV LIMIT BANNER */}
      {isAtLimit && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-800 dark:text-amber-300">
            <span className="font-semibold">Maximum CV Limit Reached (5 of 5):</span> You have reached your allocated quota. Delete an existing CV if you wish to create or duplicate another.
          </div>
        </div>
      )}

      {/* STATS ROW */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Card>
          <CardContent className="p-3 sm:p-5 flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                My CVs
              </p>
              <p className="text-base sm:text-2xl font-bold font-display text-slate-900 dark:text-white mt-0.5">
                {cvs.length} <span className="text-[11px] sm:text-sm font-normal text-slate-400">/ 5</span>
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 sm:p-5 flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                Account
              </p>
              <div className="mt-1 flex items-center justify-center sm:justify-start">
                {user?.emailVerified ? (
                  <Badge variant="success" className="text-[10px] sm:text-xs px-2 py-0.5">Verified</Badge>
                ) : (
                  <Badge variant="warning" className="text-[10px] sm:text-xs px-2 py-0.5">Unverified</Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3 sm:p-5 flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
              <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                Plan
              </p>
              <p className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                Free Forever
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CV JOB MATCHER QUICK TOGGLE STRIP */}
      {!loading && cvs.length > 0 && jobPrefs && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_3px_0_rgb(15_23_42/0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Smart CV Job Matcher
                </p>
                <Badge variant={jobPrefs.enabled ? 'success' : 'outline'} className="text-[10px]">
                  {jobPrefs.enabled ? 'ON' : 'OFF'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {jobPrefs.enabled
                  ? `${matchedJobCount} matched job${matchedJobCount === 1 ? '' : 's'} ready based on your CV skills & location.`
                  : 'Turn on to receive CV-matched jobs and email alerts automatically.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <Button
              variant="outline"
              size="sm"
              loading={togglingJobs}
              onClick={handleQuickToggleJobs}
            >
              {jobPrefs.enabled ? 'Turn Off' : 'Turn On'}
            </Button>
            <Link href="/jobs">
              <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                {matchedJobCount > 0 ? `View Jobs (${matchedJobCount})` : 'Open Jobs'}
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* QUICK ONBOARDING GUIDE FOR FIRST-TIME USERS */}
      {!loading && cvs.length <= 1 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-xs sm:text-sm">
              <Sparkles className="h-4 w-4 text-primary-600 dark:text-primary-400" />
              <span>Quick Start Guide</span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">3 simple steps</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/90 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800/80">
              <div className="h-6 w-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-primary-600 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                1
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">Select Template</p>
                <p className="text-[11px] text-slate-500 truncate">108+ ATS &amp; modern layouts</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/90 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800/80">
              <div className="h-6 w-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-primary-600 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                2
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">Enhance with AI</p>
                <p className="text-[11px] text-slate-500 truncate">Auto-fill &amp; STAR bullets</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/90 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800/80">
              <div className="h-6 w-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-primary-600 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                3
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">Export &amp; Match</p>
                <p className="text-[11px] text-slate-500 truncate">PDF, Word &amp; job alerts</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CV LIST */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Your Documents</h2>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" withLogo label="Loading your resumes..." />
          </div>
        ) : cvs.length === 0 ? (
          <EmptyState
            title="No CVs Created Yet"
            description="Create your first job-winning resume with our ATS-friendly builder and smart AI assistant."
            actionLabel="Create Your First CV"
            onAction={() => router.push('/cv/new')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {cvs.map((cv) => {
              const isCompleted =
                cv.config?.wizardCompleted === true || cv.data?.meta?.wizardCompleted === true;
              const currentStep = cv.config?.wizardStep || cv.data?.meta?.wizardStep || 1;
              const primaryTargetUrl = isCompleted
                ? `/cv/${cv.id}/editor`
                : `/cv/${cv.id}/wizard?step=${currentStep}`;

              return (
              <Card
                key={cv.id}
                className="flex flex-col justify-between hover:shadow-md transition-shadow group border-slate-200 dark:border-slate-800 rounded-2xl"
              >
                <div>
                  {/* Thumbnail Container */}
                  <div className="relative aspect-[3/4] bg-slate-100 dark:bg-slate-900 overflow-hidden rounded-t-2xl border-b border-slate-100 dark:border-slate-800">
                    <Link href={primaryTargetUrl} className="block w-full h-full cursor-pointer">
                      <CvPreviewFrame cvId={cv.id} title={`${cv.title} preview`} />
                    </Link>

                    {/* Status Badge */}
                    <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 pointer-events-none">
                      {!isCompleted ? (
                        <Badge variant="warning" className="text-[9px] sm:text-xs px-1.5 py-0 bg-amber-500 text-white shadow-xs font-semibold">
                          Step {currentStep}/10 (Draft)
                        </Badge>
                      ) : cv.is_public ? (
                        <Badge variant="success" className="text-[9px] sm:text-xs px-1.5 py-0 shadow-xs">Public</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[9px] sm:text-xs px-1.5 py-0 bg-white/90 dark:bg-slate-900/90 shadow-xs">Private</Badge>
                      )}
                    </div>

                    {/* Desktop Hover Overlay */}
                    <div className="hidden sm:flex absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center gap-2 backdrop-blur-[2px]">
                      <Link href={primaryTargetUrl}>
                        <Button variant="primary" size="sm" leftIcon={isCompleted ? <Edit3 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}>
                          {isCompleted ? 'Edit CV' : `Resume Step ${currentStep}`}
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Title & Metadata */}
                  <div className="p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
                    <h3 className="font-semibold text-xs sm:text-base text-slate-900 dark:text-white truncate" title={cv.title}>
                      {cv.title}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                      Updated {formatDate(cv.updated_at)}
                    </p>
                  </div>
                </div>

                {/* Mobile Actions (Clean full-width row opening bottom sheet) */}
                <div className="sm:hidden p-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2">
                  <Link href={primaryTargetUrl} className="flex-1 min-w-0">
                    <Button
                      variant={isCompleted ? 'primary' : 'secondary'}
                      size="sm"
                      fullWidth
                      className={`text-xs h-9 font-semibold ${
                        !isCompleted ? 'bg-amber-500 hover:bg-amber-600 text-white' : ''
                      }`}
                    >
                      {isCompleted ? 'Edit CV' : `Resume · ${currentStep}/10`}
                    </Button>
                  </Link>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExportDownload(cv.id, 'pdf', cv.title)}
                    loading={downloadingId === cv.id}
                    className="h-9 px-3 text-xs font-semibold text-primary-600 dark:text-primary-400 border-primary-200 dark:border-primary-900 shrink-0"
                    title="Download PDF directly"
                    aria-label="Download PDF"
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    <span>PDF</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setMobileSheetCv(cv)}
                    className="h-9 w-9 p-0 text-slate-600 dark:text-slate-300 shrink-0"
                    aria-label="More actions"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>

                {/* Desktop Actions Footer */}
                <div className="hidden sm:flex p-4 pt-0 border-t border-slate-100 dark:border-slate-800/80 items-center justify-between gap-1 text-slate-500">
                  <Link href={primaryTargetUrl}>
                    <Button
                      variant={isCompleted ? 'ghost' : 'outline'}
                      size="sm"
                      aria-label={isCompleted ? 'Edit CV in Studio' : `Resume Step ${currentStep}`}
                      title={isCompleted ? 'Edit CV in Studio' : `Resume Step ${currentStep} in Wizard`}
                      className={!isCompleted ? 'text-amber-600 border-amber-300 dark:border-amber-800' : ''}
                    >
                      {isCompleted ? <Edit3 className="h-4 w-4" /> : <Sparkles className="h-4 w-4 text-amber-500" />}
                    </Button>
                  </Link>

                  <Link href={`/cv/${cv.id}/wizard?step=${currentStep}`}>
                    <Button variant="ghost" size="sm" aria-label="Open Wizard" title="Open Setup Wizard">
                      <Sparkles className="h-4 w-4 text-primary-500" />
                    </Button>
                  </Link>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDuplicate(cv)}
                    aria-label="Duplicate"
                    title="Duplicate CV"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleShareCv(cv)}
                    aria-label="Share"
                    title="Share CV via Apps or Link"
                  >
                    <Share2 className={cv.is_public ? 'h-4 w-4 text-emerald-500' : 'h-4 w-4'} />
                  </Button>

                  {/* Export Dropdown */}
                  <div className="relative">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setActiveDownloadMenu(activeDownloadMenu === cv.id ? null : cv.id)
                      }
                      loading={downloadingId === cv.id}
                      aria-label="Download formats"
                    >
                      <Download className="h-4 w-4" />
                      <ChevronDown className="h-3 w-3 ml-0.5 text-slate-400" />
                    </Button>

                    {activeDownloadMenu === cv.id && (
                      <div className="absolute right-0 bottom-full mb-2 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 text-left text-xs">
                        <button
                          type="button"
                          onClick={() => handleExportDownload(cv.id, 'pdf', cv.title)}
                          className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                        >
                          Download as PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportDownload(cv.id, 'docx', cv.title)}
                          className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                        >
                          Download as DOCX
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportDownload(cv.id, 'png', cv.title)}
                          className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                        >
                          Download as PNG
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportDownload(cv.id, 'jpg', cv.title)}
                          className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                        >
                          Download as JPG
                        </button>
                        <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                        <button
                          type="button"
                          onClick={async () => {
                            setActiveDownloadMenu(null);
                            const shared = await sharePdfFileViaNativeSheet(cv.id, cv.title);
                            if (!shared) {
                              handleExportDownload(cv.id, 'pdf', cv.title);
                            }
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-primary-600 dark:text-primary-400 font-semibold flex items-center justify-between"
                        >
                          <span>Share PDF to Apps</span>
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(cv)}
                    className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    aria-label="Delete CV"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
          </div>
        )}
      </div>

      {/* QUICK ACTIONS ROW */}
      <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link href="/templates" className="block">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary-500 transition-colors flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm text-slate-900 dark:text-white">Explore Resume Templates</p>
                <p className="text-xs text-slate-500">Browse 108+ ATS, executive, regional, and photo layouts</p>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </div>
          </Link>
          <Link href="/cv/new" className="block">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary-500 transition-colors flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm text-slate-900 dark:text-white">Launch Guided Resume Wizard</p>
                <p className="text-xs text-slate-500">Step-by-step assistant with real-time AI bullet suggestions</p>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </div>
          </Link>
        </div>
      </div>

      {/* MOBILE BOTTOM ACTION SHEET (ZERO CLIPPING) */}
      {mobileSheetCv && (
        <div className="fixed inset-0 z-50 sm:hidden flex items-end justify-center bg-slate-950/60 backdrop-blur-xs animate-in fade-in" onClick={() => setMobileSheetCv(null)}>
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 shadow-2xl p-4 pb-6 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0 pr-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{mobileSheetCv.title}</p>
                <p className="text-[11px] text-slate-400">Updated {formatDate(mobileSheetCv.updated_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetCv(null)}
                aria-label="Close actions"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1 text-sm">
              <Link
                href={`/cv/${mobileSheetCv.id}/wizard?step=${mobileSheetCv.config?.wizardStep || mobileSheetCv.data?.meta?.wizardStep || 1}`}
                onClick={() => setMobileSheetCv(null)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium"
              >
                <Sparkles className="h-4 w-4 text-primary-600" />
                <span>Open Step Wizard</span>
              </Link>
              <Link
                href={`/cv/${mobileSheetCv.id}/editor`}
                onClick={() => setMobileSheetCv(null)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium"
              >
                <Edit3 className="h-4 w-4 text-slate-500" />
                <span>Full Studio Editor</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  const target = mobileSheetCv;
                  setMobileSheetCv(null);
                  handleDuplicate(target);
                }}
                className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium"
              >
                <Copy className="h-4 w-4 text-slate-500" />
                <span>Duplicate CV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = mobileSheetCv;
                  setMobileSheetCv(null);
                  handleShareCv(target);
                }}
                className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium"
              >
                <Share2 className="h-4 w-4 text-emerald-500" />
                <span>Share Web Link</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = mobileSheetCv;
                  setMobileSheetCv(null);
                  try {
                    const shared = await sharePdfFileViaNativeSheet(target.id, target.title);
                    if (!shared) handleExportDownload(target.id, 'pdf', target.title);
                  } catch {
                    handleExportDownload(target.id, 'pdf', target.title);
                  }
                }}
                className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-primary-600 dark:text-primary-400 font-semibold"
              >
                <Share2 className="h-4 w-4" />
                <span>Share PDF to Apps</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

              <div className="grid grid-cols-2 gap-2 py-1">
                {(['pdf', 'docx', 'png', 'jpg'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      const target = mobileSheetCv;
                      setMobileSheetCv(null);
                      handleExportDownload(target.id, fmt, target.title);
                    }}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-800 dark:text-slate-100"
                  >
                    <Download className="h-3.5 w-3.5 text-primary-600" />
                    <span>Download {fmt.toUpperCase()}</span>
                  </button>
                ))}
              </div>

              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

              <button
                type="button"
                onClick={() => {
                  const target = mobileSheetCv;
                  setMobileSheetCv(null);
                  setDeleteTarget(target);
                }}
                className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 font-semibold"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete CV</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHARE LIVE LINK DIALOG */}
      <ShareCvModal
        isOpen={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        cv={
          shareTarget
            ? {
                id: shareTarget.id,
                title: shareTarget.title,
                isPublic: Boolean(shareTarget.is_public),
                publicSlug: shareTarget.public_slug || null,
                publicAllowPdf: shareTarget.config?.publicAllowPdf,
                publicHideContact: shareTarget.config?.publicHideContact,
              }
            : null
        }
        onUpdated={(patch) => {
          if (!shareTarget) return;
          const updatedItem: CvItem = {
            ...shareTarget,
            is_public: patch.isPublic,
            public_slug: patch.publicSlug,
            config: {
              ...(shareTarget.config || {}),
              ...(patch.publicAllowPdf !== undefined ? { publicAllowPdf: patch.publicAllowPdf } : {}),
              ...(patch.publicHideContact !== undefined ? { publicHideContact: patch.publicHideContact } : {}),
            },
          };
          setShareTarget(updatedItem);
          setCvs((prev) => prev.map((item) => (item.id === updatedItem.id ? updatedItem : item)));
        }}
      />

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete CV Document"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? All version snapshots will be permanently removed.`}
        confirmLabel="Delete Permanently"
      />
    </div>
  );
}
