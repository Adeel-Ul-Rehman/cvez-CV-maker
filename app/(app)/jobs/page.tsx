'use client';

import React, { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useLockBodyScroll } from '@/components/ui/modal';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { toastSuccess, toastError, toastInfo } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import {
  Briefcase,
  RefreshCw,
  Mail,
  Bell,
  MapPin,
  Sparkles,
  ExternalLink,
  Trash2,
  Bookmark,
  SlidersHorizontal,
  Search,
  CheckCircle2,
  Building2,
  Clock,
  Globe,
  FileText,
  X,
  ArrowUpDown,
  DollarSign,
  UploadCloud,
  AlertTriangle,
  Wand2,
  Compass,
  Plane,
  Home,
} from 'lucide-react';

type WorkScope = 'local' | 'national' | 'international';
type JobCvSource = 'library' | 'uploaded';

interface JobAlertPreferences {
  userId: string;
  enabled: boolean;
  emailNotifications: boolean;
  inAppNotifications: boolean;
  activeCvId: string | null;
  cvSource: JobCvSource;
  uploadedCvName: string | null;
  hasUploadedCv: boolean;
  frequency: 'instant' | 'daily';
  workScope: WorkScope;
  openToRelocate: boolean;
  openToRemote: boolean;
  minMatchScore: number;
  dailyCap: number;
  preferredLocation: string | null;
  preferredRole: string | null;
  remoteOnly: boolean;
  lastFetchedAt: string | null;
  lastEmailedAt: string | null;
}

interface CvOption {
  id: string;
  title: string;
  templateKey: string;
  updatedAt: string;
}

interface ProfileSummary {
  cvId: string;
  cvTitle: string;
  cvSource: JobCvSource;
  role: string;
  location: string;
  skills: string[];
  workScope: WorkScope;
  openToRelocate: boolean;
  openToRemote: boolean;
  minMatchScore: number;
}

interface MatchedJob {
  id: string;
  cvId: string | null;
  externalId: string;
  source: string;
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  jobType: string | null;
  salary: string | null;
  description: string;
  applyUrl: string;
  companyLogo: string | null;
  tags: string[];
  matchedSkills: string[];
  matchScore: number;
  matchReason: string | null;
  isRead: boolean;
  isSaved: boolean;
  postedAt: string;
  createdAt: string;
}

interface JobsDashboardResponse {
  preferences: JobAlertPreferences;
  cvs: CvOption[];
  profileSummary: ProfileSummary | null;
  jobs: MatchedJob[];
  counts: {
    total: number;
    unread: number;
    saved: number;
    unreadNotifications: number;
  };
}

const PAGE_SIZE = 10;
const EXPIRY_DAYS = 7;

function formatPostedAgo(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const diffHr = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHr < 24) return 'Today';
  const days = Math.floor(diffHr / 24);
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

function formatExpiryLeft(iso: string): { label: string; urgent: boolean } {
  const ageDays = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24)));
  const left = Math.max(0, EXPIRY_DAYS - ageDays);
  if (left === 0) return { label: 'Expires today', urgent: true };
  if (left === 1) return { label: '1d left', urgent: true };
  return { label: `${left}d left`, urgent: false };
}

function formatReleaseDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatSourceLabel(source: string): string {
  switch (source) {
    case 'remotive':
      return 'Remotive';
    case 'arbeitnow':
      return 'Arbeitnow';
    case 'remoteok':
      return 'RemoteOK';
    case 'themuse':
      return 'The Muse';
    case 'jsearch':
      return 'JSearch';
    default:
      return source;
  }
}

function ToggleSwitch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-700'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

function JobsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const deepLinkedJobId = searchParams.get('jobId');
  const setupModeParam = searchParams.get('setup') === '1' || searchParams.get('tab') === 'settings';

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [preferences, setPreferences] = useState<JobAlertPreferences | null>(null);
  const [cvs, setCvs] = useState<CvOption[]>([]);
  const [profileSummary, setProfileSummary] = useState<ProfileSummary | null>(null);
  const [jobs, setJobs] = useState<MatchedJob[]>([]);
  const [counts, setCounts] = useState({ total: 0, unread: 0, saved: 0, unreadNotifications: 0 });

  const [selectedJob, setSelectedJob] = useState<MatchedJob | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  useLockBodyScroll(mobileDetailOpen && Boolean(selectedJob));

  const [settingsOpen, setSettingsOpen] = useState(setupModeParam);
  const [pendingDisableConfirm, setPendingDisableConfirm] = useState(false);

  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'saved'>('all');
  const [sortBy, setSortBy] = useState<'relevant' | 'latest'>('relevant');
  const [searchText, setSearchText] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Settings Form Drafts
  const [cvSourceDraft, setCvSourceDraft] = useState<JobCvSource>('library');
  const [activeCvIdDraft, setActiveCvIdDraft] = useState<string>('');
  const [workScopeDraft, setWorkScopeDraft] = useState<WorkScope>('national');
  const [openToRelocateDraft, setOpenToRelocateDraft] = useState(false);
  const [openToRemoteDraft, setOpenToRemoteDraft] = useState(true);
  const [minMatchScoreDraft, setMinMatchScoreDraft] = useState(60);
  const [emailNotificationsDraft, setEmailNotificationsDraft] = useState(true);
  const [inAppNotificationsDraft, setInAppNotificationsDraft] = useState(true);
  const [roleDraft, setRoleDraft] = useState('');
  const [locationDraft, setLocationDraft] = useState('');

  // Device CV Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [usePasteFallback, setUsePasteFallback] = useState(false);
  const [pasteCvText, setPasteCvText] = useState('');

  const notifyBellRefresh = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cvez:notifications-updated'));
    }
  };

  const syncDraftsFromPrefs = (p: JobAlertPreferences, cvList: CvOption[]) => {
    setCvSourceDraft(p.cvSource || (cvList.length === 0 && p.hasUploadedCv ? 'uploaded' : 'library'));
    setActiveCvIdDraft(p.activeCvId || cvList[0]?.id || '');
    setWorkScopeDraft(p.workScope || 'national');
    setOpenToRelocateDraft(Boolean(p.openToRelocate));
    setOpenToRemoteDraft(p.openToRemote !== undefined ? Boolean(p.openToRemote) : true);
    setMinMatchScoreDraft(p.minMatchScore ?? 60);
    setEmailNotificationsDraft(Boolean(p.emailNotifications));
    setInAppNotificationsDraft(Boolean(p.inAppNotifications));
    setRoleDraft(p.preferredRole || '');
    setLocationDraft(p.preferredLocation || '');
  };

  const fetchDashboard = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      try {
        const qs = new URLSearchParams({
          sort: sortBy,
          filter: filterTab,
          search: searchText,
        });
        const res = await api.get<JobsDashboardResponse>(`/api/jobs?${qs.toString()}`);
        setPreferences(res.preferences);
        setCvs(res.cvs || []);
        setProfileSummary(res.profileSummary || null);
        setJobs(res.jobs || []);
        setCounts(res.counts || { total: 0, unread: 0, saved: 0, unreadNotifications: 0 });
        syncDraftsFromPrefs(res.preferences, res.cvs || []);

        if (!res.preferences?.enabled || setupModeParam) {
          setSettingsOpen(true);
        }

        if (!deepLinkedJobId && res.jobs?.length > 0) {
          setSelectedJob((prev) => {
            if (prev) {
              const updated = res.jobs.find((j) => j.id === prev.id);
              return updated || res.jobs[0];
            }
            return res.jobs[0];
          });
        } else if (!res.jobs?.length) {
          setSelectedJob(null);
        }
      } catch (err: any) {
        toastError('Could not load jobs', err?.message);
      } finally {
        setLoading(false);
      }
    },
    [sortBy, filterTab, searchText, deepLinkedJobId, setupModeParam]
  );

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Reset pagination when filters/sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterTab, sortBy, searchText]);

  // Deep link handler (?jobId=...)
  useEffect(() => {
    if (!deepLinkedJobId) return;
    let active = true;
    (async () => {
      try {
        const res = await api.get<{ job: MatchedJob }>(`/api/jobs/${encodeURIComponent(deepLinkedJobId)}`);
        if (!active || !res.job) return;
        setSelectedJob(res.job);
        setMobileDetailOpen(true);
        setSettingsOpen(false);
        setJobs((prev) => {
          const exists = prev.some((j) => j.id === res.job.id);
          return exists ? prev.map((j) => (j.id === res.job.id ? res.job : j)) : [res.job, ...prev];
        });
        notifyBellRefresh();
      } catch {
        // Ignore if expired/deleted
      }
    })();
    return () => {
      active = false;
    };
  }, [deepLinkedJobId]);

  const handleUploadDeviceCv = async (file: File | null, pasted?: string) => {
    if (!file && (!pasted || pasted.trim().length < 40)) {
      setUploadError('Select a CV file (.pdf, .docx, image) or paste at least 40 characters.');
      return;
    }

    setUploadingCv(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      if (file) fd.append('file', file);
      if (pasted) fd.append('rawText', pasted.trim());

      const res = await apiClient<{
        preferences: JobAlertPreferences;
        extractedProfile: ProfileSummary;
      }>('/api/jobs/upload-cv', {
        method: 'POST',
        body: fd,
      });

      const payload = (res as any).data || res;
      const updatedPrefs = payload.preferences;
      setPreferences(updatedPrefs);
      setProfileSummary(payload.extractedProfile);
      setCvSourceDraft('uploaded');
      setUsePasteFallback(false);
      setPasteCvText('');
      toastSuccess('CV Verified & Ready', `Matching profile extracted from ${updatedPrefs.uploadedCvName || 'your CV'}.`);
    } catch (err: any) {
      const msg = err?.message || 'Could not process CV file.';
      setUploadError(msg);
      toastError('CV Verification Failed', msg);
    } finally {
      setUploadingCv(false);
    }
  };

  const handleSaveSettingsAndMatch = async () => {
    if (cvSourceDraft === 'uploaded' && !preferences?.hasUploadedCv) {
      toastError('No uploaded CV yet', 'Upload your CV file first or switch to My CVez Resume.');
      return;
    }
    if (cvSourceDraft === 'library' && cvs.length === 0) {
      toastError('No CV selected', 'Upload your CV from device or create one first.');
      return;
    }

    setSavingPrefs(true);
    setSyncing(true);
    try {
      await api.patch<{ preferences: JobAlertPreferences }>('/api/jobs/preferences', {
        enabled: true,
        cvSource: cvSourceDraft,
        activeCvId: cvSourceDraft === 'library' ? activeCvIdDraft || cvs[0]?.id || null : preferences?.activeCvId,
        workScope: workScopeDraft,
        openToRelocate: openToRelocateDraft,
        openToRemote: openToRemoteDraft,
        minMatchScore: minMatchScoreDraft,
        emailNotifications: emailNotificationsDraft,
        inAppNotifications: inAppNotificationsDraft,
        frequency: 'daily',
        preferredRole: roleDraft.trim() || null,
        preferredLocation: locationDraft.trim() || null,
      });

      const syncRes = await api.post<{
        syncedCount: number;
        newCount: number;
        emailedCount: number;
        dailyCapReached?: boolean;
      }>('/api/jobs/sync', {});

      setSettingsOpen(false);
      if (setupModeParam) {
        router.replace('/jobs');
      }

      if (syncRes.newCount > 0) {
        toastSuccess(`Matched ${syncRes.newCount} top job${syncRes.newCount > 1 ? 's' : ''}!`);
      } else if (syncRes.dailyCapReached) {
        toastInfo('Daily top-5 limit reached', 'Check back tomorrow or review today’s top matches below.');
      } else {
        toastInfo('Settings saved', `Filter set to ${minMatchScoreDraft}%+ match (${workScopeDraft}).`);
      }

      notifyBellRefresh();
      await fetchDashboard({ silent: true });
    } catch (err: any) {
      toastError('Could not save settings', err?.message);
    } finally {
      setSavingPrefs(false);
      setSyncing(false);
    }
  };

  const handleManualSync = async () => {
    const hasActiveCv =
      (preferences?.cvSource === 'uploaded' && preferences?.hasUploadedCv) || cvs.length > 0;
    if (!hasActiveCv) {
      setSettingsOpen(true);
      toastInfo('Add your CV first', 'Choose a CVez resume or upload a CV from your device.');
      return;
    }

    setSyncing(true);
    try {
      const res = await api.post<{
        syncedCount: number;
        newCount: number;
        emailedCount: number;
        dailyCapReached?: boolean;
      }>('/api/jobs/sync', {});

      if (res.newCount > 0) {
        toastSuccess(`Found ${res.newCount} new top match${res.newCount > 1 ? 'es' : ''}!`);
      } else if (res.dailyCapReached) {
        toastInfo('Daily limit reached (Top 5/day)', 'Showing your best fresh matches to keep your feed focused.');
      } else if (res.syncedCount > 0) {
        toastInfo('Feed up to date', `All fresh ${preferences?.minMatchScore ?? 60}%+ matches are shown.`);
      } else {
        toastInfo('No new jobs found', 'Try lowering minimum match % or expanding Work Scope in Settings.');
      }

      notifyBellRefresh();
      await fetchDashboard({ silent: true });
    } catch (err: any) {
      toastError('Refresh failed', err?.message);
    } finally {
      setSyncing(false);
    }
  };

  const handlePauseMatcher = async () => {
    setSavingPrefs(true);
    try {
      const res = await api.patch<{ preferences: JobAlertPreferences }>('/api/jobs/preferences', {
        enabled: false,
      });
      setPreferences(res.preferences);
      setPendingDisableConfirm(false);
      toastSuccess('Job Matcher paused');
      notifyBellRefresh();
    } catch (err: any) {
      toastError('Update failed', err?.message);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSelectJob = async (job: MatchedJob, openSheetOnMobile = true) => {
    setSelectedJob(job);
    if (openSheetOnMobile) setMobileDetailOpen(true);

    if (!job.isRead) {
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isRead: true } : j)));
      setCounts((prev) => ({ ...prev, unread: Math.max(0, prev.unread - 1) }));
      try {
        await api.get(`/api/jobs/${job.id}`);
        notifyBellRefresh();
      } catch {
        // Ignore read receipt error
      }
    }
  };

  const handleToggleSave = async (job: MatchedJob, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextSaved = !job.isSaved;
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isSaved: nextSaved } : j)));
    if (selectedJob?.id === job.id) {
      setSelectedJob({ ...job, isSaved: nextSaved });
    }
    setCounts((prev) => ({
      ...prev,
      saved: Math.max(0, prev.saved + (nextSaved ? 1 : -1)),
    }));
    try {
      await api.patch(`/api/jobs/${job.id}`, { isSaved: nextSaved });
      toastSuccess(nextSaved ? 'Job saved' : 'Removed from saved');
    } catch (err: any) {
      toastError('Could not update job', err?.message);
      fetchDashboard({ silent: true });
    }
  };

  const handleDeleteJob = async (jobId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const target = jobs.find((j) => j.id === jobId);
    const remaining = jobs.filter((j) => j.id !== jobId);
    setJobs(remaining);

    if (selectedJob?.id === jobId) {
      setSelectedJob(remaining[0] || null);
      setMobileDetailOpen(false);
    }

    if (target) {
      setCounts((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        unread: !target.isRead ? Math.max(0, prev.unread - 1) : prev.unread,
        saved: target.isSaved ? Math.max(0, prev.saved - 1) : prev.saved,
      }));
    }

    try {
      await api.delete(`/api/jobs/${jobId}`);
      toastSuccess('Job dismissed');
      notifyBellRefresh();
    } catch (err: any) {
      toastError('Delete failed', err?.message);
      fetchDashboard({ silent: true });
    }
  };

  if (loading && !preferences) {
    return (
      <div className="py-24 flex justify-center">
        <Spinner size="lg" withLogo label="Loading matched jobs..." />
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedJobs = jobs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* TOP BAR */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="h-5 w-5 sm:h-6 sm:w-6 text-primary-600 dark:text-primary-400 shrink-0" />
                <span>CV Job Matcher</span>
              </h1>
              <Badge variant={preferences?.enabled ? 'success' : 'outline'} size="sm">
                {preferences?.enabled ? 'Active' : 'Setup Needed'}
              </Badge>
              {preferences?.enabled && (
                <Badge variant="primary" size="sm">
                  ≥ {preferences.minMatchScore}% Match
                </Badge>
              )}
            </div>
            {profileSummary && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                {profileSummary.cvTitle} · {profileSummary.role} ({profileSummary.location})
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Master Active Switch */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Matcher
              </span>
              <ToggleSwitch
                label="Toggle CV Job Matcher"
                checked={Boolean(preferences?.enabled)}
                disabled={savingPrefs}
                onChange={(val) => {
                  if (val) {
                    setSettingsOpen(true);
                  } else {
                    setPendingDisableConfirm(true);
                  }
                }}
              />
            </div>

            <Button
              variant={settingsOpen ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setSettingsOpen((v) => !v)}
              leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              className="whitespace-nowrap"
            >
              Settings
            </Button>

            <Button
              variant="ai"
              size="sm"
              loading={syncing}
              onClick={handleManualSync}
              leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', syncing && 'animate-spin')} />}
              className="whitespace-nowrap"
            >
              Find Jobs
            </Button>
          </div>
        </div>
      </div>

      {/* DEDICATED JOB MATCHER SETUP / SETTINGS PANEL */}
      {settingsOpen && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-violet-200/90 dark:border-violet-900/60 p-4 sm:p-6 shadow-sm space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <span>Matcher Settings</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick your CV, work region, relocation preference, and minimum match score.
              </p>
            </div>
            {preferences?.enabled && (
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close settings"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* 1. CV SOURCE (CVez Resume OR Upload Device CV) */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                1. CV Source
              </label>
              <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 self-start">
                <button
                  type="button"
                  onClick={() => setCvSourceDraft('library')}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap',
                    cvSourceDraft === 'library'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  )}
                >
                  My CVez Resume
                </button>
                <button
                  type="button"
                  onClick={() => setCvSourceDraft('uploaded')}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap',
                    cvSourceDraft === 'uploaded'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-violet-700 dark:text-violet-300'
                  )}
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>Import from Device</span>
                </button>
              </div>
            </div>

            {cvSourceDraft === 'library' ? (
              cvs.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                  <span>No CVez resumes yet. Create one or switch to &quot;Import from Device&quot;.</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ai" onClick={() => setCvSourceDraft('uploaded')}>
                      Import Device CV
                    </Button>
                    <Link href="/cv/new">
                      <Button size="sm" variant="outline">Create CV</Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <select
                  aria-label="Select CVez Resume"
                  value={activeCvIdDraft}
                  onChange={(e) => setActiveCvIdDraft(e.target.value)}
                  className="w-full sm:max-w-md h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  {cvs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              )
            ) : (
              <div className="space-y-2.5">
                {preferences?.hasUploadedCv && (
                  <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold text-emerald-900 dark:text-emerald-200 truncate">
                        Active CV: {preferences.uploadedCvName || 'Uploaded Resume'}
                      </span>
                    </div>
                    <Badge variant="success" size="sm">Ready</Badge>
                  </div>
                )}

                {uploadError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    Supports PDF, Word (.docx), or CV image (.png, .jpg, .webp) · Doesn&apos;t use your 5 My CVs limit
                  </span>
                  <button
                    type="button"
                    onClick={() => setUsePasteFallback((v) => !v)}
                    className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline shrink-0"
                  >
                    {usePasteFallback ? 'Upload file' : 'Paste text'}
                  </button>
                </div>

                {!usePasteFallback ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dropped = e.dataTransfer.files?.[0] || null;
                      if (dropped) handleUploadDeviceCv(dropped);
                    }}
                    onClick={() => !uploadingCv && fileInputRef.current?.click()}
                    className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-violet-400 bg-slate-50/70 dark:bg-slate-950/40 p-5 text-center cursor-pointer transition-colors"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        if (f) handleUploadDeviceCv(f);
                      }}
                      className="hidden"
                    />
                    {uploadingCv ? (
                      <div className="flex flex-col items-center gap-2 py-2">
                        <Spinner size="md" className="text-violet-600" />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Verifying &amp; reading your CV...
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <UploadCloud className="h-6 w-6 text-violet-600 mx-auto" />
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          Tap to choose or drag your CV here
                        </p>
                        <p className="text-xs text-slate-500">Max size 6 MB</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <textarea
                      rows={4}
                      value={pasteCvText}
                      onChange={(e) => setPasteCvText(e.target.value)}
                      placeholder="Paste your CV text..."
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                    <Button
                      type="button"
                      variant="ai"
                      size="sm"
                      loading={uploadingCv}
                      onClick={() => handleUploadDeviceCv(null, pasteCvText)}
                    >
                      Verify &amp; Load CV
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. WORK SCOPE & RELOCATION */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              2. Work Region &amp; Flexibility
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {([
                { key: 'local', label: 'Local City', sub: 'City/area in your CV only', icon: Home },
                { key: 'national', label: 'National', sub: 'Jobs across your country', icon: Compass },
                { key: 'international', label: 'International', sub: 'Global & worldwide opportunities', icon: Plane },
              ] as const).map((opt) => {
                const Icon = opt.icon;
                const active = workScopeDraft === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setWorkScopeDraft(opt.key)}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer',
                      active
                        ? 'border-primary-600 bg-primary-50/70 dark:bg-primary-950/30 ring-1 ring-primary-500/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 hover:border-slate-300'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 mt-0.5 shrink-0',
                        active ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400'
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{opt.label}</p>
                      <p className="text-[11px] text-slate-500 leading-tight mt-0.5">{opt.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="preferred-role-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Role (Optional)
                </label>
                <input
                  id="preferred-role-input"
                  type="text"
                  value={roleDraft}
                  onChange={(e) => setRoleDraft(e.target.value)}
                  placeholder={profileSummary?.role || 'Auto from CV'}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label htmlFor="preferred-location-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  City / Country (Optional)
                </label>
                <input
                  id="preferred-location-input"
                  type="text"
                  value={locationDraft}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  placeholder={profileSummary?.location || 'Auto from CV (e.g. Lahore, Pakistan)'}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                <ToggleSwitch
                  label="Open to relocate"
                  checked={openToRelocateDraft}
                  onChange={setOpenToRelocateDraft}
                />
                <span>Open to Relocate</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                <ToggleSwitch
                  label="Open to remote work"
                  checked={openToRemoteDraft}
                  onChange={setOpenToRemoteDraft}
                />
                <span>Include Remote Jobs</span>
              </label>
            </div>
          </div>

          {/* 3. MINIMUM MATCH SCORE & ALERTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="min-match-range" className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  3. Minimum Relevance
                </label>
                <Badge variant="primary" size="sm">
                  {minMatchScoreDraft}%+ Only
                </Badge>
              </div>
              <input
                id="min-match-range"
                type="range"
                min={40}
                max={90}
                step={5}
                value={minMatchScoreDraft}
                onChange={(e) => setMinMatchScoreDraft(Number(e.target.value))}
                className="w-full accent-violet-600 cursor-pointer"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                {[50, 60, 70, 80].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMinMatchScoreDraft(val)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors',
                      minMatchScoreDraft === val
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    )}
                  >
                    {val}%+
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                4. Alerts &amp; Limits
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <ToggleSwitch
                    label="Daily email alert"
                    checked={emailNotificationsDraft}
                    onChange={setEmailNotificationsDraft}
                  />
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  <span>Daily Email Digest</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <ToggleSwitch
                    label="In-app notifications"
                    checked={inAppNotificationsDraft}
                    onChange={setInAppNotificationsDraft}
                  />
                  <Bell className="h-3.5 w-3.5 text-slate-400" />
                  <span>Bell Alerts</span>
                </label>
              </div>
              <p className="text-[11px] text-slate-500">
                Daily cap: Top 5 matches/day · Max 20 inbox · Expires after 7 days
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5">
            {preferences?.enabled && (
              <Button variant="outline" size="sm" onClick={() => setSettingsOpen(false)}>
                Cancel
              </Button>
            )}
            <Button
              variant="ai"
              size="md"
              loading={savingPrefs || syncing}
              onClick={handleSaveSettingsAndMatch}
              leftIcon={<Sparkles className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              {preferences?.enabled ? 'Save & Refresh Matches' : 'Save Settings & Start Matching'}
            </Button>
          </div>
        </div>
      )}

      {/* FILTER & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {([
            { key: 'all', label: `All (${counts.total})` },
            { key: 'unread', label: `Unread (${counts.unread})` },
            { key: 'saved', label: `Saved (${counts.saved})` },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterTab(tab.key)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer',
                filterTab === tab.key
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search title, company, skill..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'relevant' ? 'latest' : 'relevant'))}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-primary-500" />
            <span>{sortBy === 'relevant' ? 'Best Match' : 'Newest'}</span>
          </button>
        </div>
      </div>

      {/* JOBS WORKSPACE */}
      {jobs.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-10">
          <EmptyState
            title={preferences?.enabled ? 'No fresh jobs above threshold' : 'Configure Your Job Matcher'}
            description={
              preferences?.enabled
                ? `Showing only fresh jobs (last 7 days) scoring ${preferences.minMatchScore}%+. Refresh or adjust Settings.`
                : 'Choose a CV, work location scope, and minimum match score above to find tailored jobs.'
            }
            actionLabel={preferences?.enabled ? 'Find Jobs' : 'Open Settings'}
            onAction={preferences?.enabled ? handleManualSync : () => setSettingsOpen(true)}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PAGINATED LIST */}
          <div className="lg:col-span-5 space-y-3">
            {paginatedJobs.map((job) => {
              const isSelected = selectedJob?.id === job.id;
              const expiry = formatExpiryLeft(job.postedAt);
              return (
                <div
                  key={job.id}
                  onClick={() => handleSelectJob(job, true)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectJob(job, true);
                    }
                  }}
                  className={cn(
                    'rounded-2xl p-4 border transition-all cursor-pointer bg-white dark:bg-slate-900',
                    isSelected
                      ? 'border-primary-500 ring-2 ring-primary-500/15 shadow-md'
                      : 'border-slate-200/90 dark:border-slate-800 hover:border-primary-300 dark:hover:border-slate-700'
                  )}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0 overflow-hidden font-bold text-sm text-primary-600">
                        {job.companyLogo ? (
                          <img src={job.companyLogo} alt={job.company} className="w-full h-full object-contain p-1 bg-white" />
                        ) : (
                          job.company.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {!job.isRead && (
                            <span className="h-2 w-2 rounded-full bg-primary-600 shrink-0" aria-label="Unread" />
                          )}
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {job.title}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                          {job.company} · {job.location}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={job.matchScore >= 75 ? 'success' : job.matchScore >= 60 ? 'primary' : 'outline'}
                      size="sm"
                      className="shrink-0 font-bold"
                    >
                      {job.matchScore}%
                    </Badge>
                  </div>

                  {job.matchedSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {job.matchedSkills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-medium"
                        >
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="font-medium text-slate-600 dark:text-slate-300 shrink-0">
                        {formatPostedAgo(job.postedAt)}
                      </span>
                      <span>·</span>
                      <span className={cn('shrink-0', expiry.urgent && 'text-amber-600 dark:text-amber-400 font-semibold')}>
                        {expiry.label}
                      </span>
                      <span>·</span>
                      <span className="truncate">{formatSourceLabel(job.source)}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleToggleSave(job, e)}
                        aria-label={job.isSaved ? 'Unsave job' : 'Save job'}
                        className={cn(
                          'p-1.5 rounded-lg transition-colors cursor-pointer',
                          job.isSaved
                            ? 'text-primary-600 bg-primary-50 dark:bg-primary-950/60'
                            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                        )}
                      >
                        <Bookmark className={cn('h-3.5 w-3.5', job.isSaved && 'fill-current')} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteJob(job.id, e)}
                        aria-label="Delete job"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            <PaginationBar
              currentPage={safePage}
              totalItems={jobs.length}
              pageSize={PAGE_SIZE}
              onPageChange={(page) => {
                setCurrentPage(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>

          {/* RIGHT DESKTOP STICKY DETAIL PANE */}
          <div className="hidden lg:block lg:col-span-7 sticky top-20">
            {selectedJob ? (
              <JobDetailCard
                job={selectedJob}
                activeCvId={preferences?.cvSource === 'library' ? preferences?.activeCvId || cvs[0]?.id || null : null}
                onToggleSave={() => handleToggleSave(selectedJob)}
                onDelete={() => handleDeleteJob(selectedJob.id)}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
                Select a job on the left to view full details and apply.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOBILE JOB DETAIL SHEET */}
      {mobileDetailOpen && selectedJob && (
        <div
          className="fixed inset-0 z-[70] lg:hidden flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-md overscroll-contain animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDetailOpen(false);
          }}
        >
          <div className="w-full max-w-xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden overscroll-contain">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Job Details
              </span>
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                aria-label="Close job details"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain p-4 sm:p-6">
              <JobDetailCard
                job={selectedJob}
                activeCvId={preferences?.cvSource === 'library' ? preferences?.activeCvId || cvs[0]?.id || null : null}
                onToggleSave={() => handleToggleSave(selectedJob)}
                onDelete={() => handleDeleteJob(selectedJob.id)}
                embedded
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirm Pause Matcher */}
      <ConfirmDialog
        isOpen={pendingDisableConfirm}
        onClose={() => setPendingDisableConfirm(false)}
        onConfirm={handlePauseMatcher}
        loading={savingPrefs}
        variant="warning"
        title="Turn Off Job Matcher?"
        message="Pause automatic CV job matching and daily email alerts."
        confirmLabel="Turn Off"
      />
    </div>
  );
}

function JobDetailCard({
  job,
  activeCvId,
  onToggleSave,
  onDelete,
  embedded = false,
}: {
  job: MatchedJob;
  activeCvId: string | null;
  onToggleSave: () => void;
  onDelete: () => void;
  embedded?: boolean;
}) {
  const expiry = formatExpiryLeft(job.postedAt);
  const tailorHref = activeCvId ? `/cv/${activeCvId}/editor` : '/cv/new?mode=tailor';

  return (
    <div
      className={cn(
        'space-y-4',
        !embedded &&
          'rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm max-h-[calc(100vh-7rem)] overflow-y-auto'
      )}
    >
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={job.matchScore >= 75 ? 'success' : 'primary'} size="sm" className="font-bold">
            {job.matchScore}% Match
          </Badge>
          {job.isRemote && (
            <Badge variant="outline" size="sm">
              Remote
            </Badge>
          )}
          {job.jobType && (
            <Badge variant="default" size="sm">
              {job.jobType}
            </Badge>
          )}
          <Badge variant={expiry.urgent ? 'warning' : 'outline'} size="sm">
            {expiry.label}
          </Badge>
          <span className="text-xs text-slate-400 ml-auto">{formatSourceLabel(job.source)}</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white leading-snug break-words">
          {job.title}
        </h2>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
            {job.company}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <Clock className="h-4 w-4 shrink-0" />
            {formatPostedAgo(job.postedAt)} ({formatReleaseDate(job.postedAt)})
          </span>
          {job.salary && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <DollarSign className="h-4 w-4 shrink-0" />
              {job.salary}
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-none"
          >
            <Button
              variant="primary"
              fullWidth
              rightIcon={<ExternalLink className="h-4 w-4" />}
              className="whitespace-nowrap"
            >
              Apply Directly
            </Button>
          </a>

          <Link href={tailorHref}>
            <Button variant="ai" leftIcon={<Wand2 className="h-4 w-4" />} className="whitespace-nowrap">
              AI Tailor CV
            </Button>
          </Link>

          <Button
            variant="secondary"
            onClick={onToggleSave}
            leftIcon={<Bookmark className={cn('h-4 w-4', job.isSaved && 'fill-primary-600 text-primary-600')} />}
          >
            {job.isSaved ? 'Saved' : 'Save'}
          </Button>

          <Button
            variant="ghost"
            onClick={onDelete}
            className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            Remove
          </Button>
        </div>
      </div>

      {/* Why It Matches */}
      <div className="p-3.5 rounded-2xl bg-primary-50/60 dark:bg-primary-950/25 border border-primary-200/70 dark:border-primary-800/50 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-primary-700 dark:text-primary-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{job.matchReason || 'Matches your CV'}</span>
        </div>
        {job.matchedSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {job.matchedSkills.map((skill) => (
              <span
                key={skill}
                className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-primary-200/60 dark:border-primary-800/50 text-xs font-medium text-primary-700 dark:text-primary-300"
              >
                ✓ {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Description</h3>
        <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line break-words">
          {job.description || 'Open the direct apply link above to read the full posting.'}
        </div>
      </div>
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex justify-center">
          <Spinner size="lg" withLogo label="Loading matched jobs..." />
        </div>
      }
    >
      <JobsPageContent />
    </Suspense>
  );
}
