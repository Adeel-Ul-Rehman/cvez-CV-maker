'use client';

import React, { Suspense, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useLockBodyScroll } from '@/components/ui/modal';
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
} from 'lucide-react';

interface JobAlertPreferences {
  userId: string;
  enabled: boolean;
  emailNotifications: boolean;
  inAppNotifications: boolean;
  activeCvId: string | null;
  frequency: 'instant' | 'daily';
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
  role: string;
  location: string;
  skills: string[];
  remotePreferred: boolean;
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

function formatPostedAgo(iso: string): string {
  const diffHr = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60)));
  if (diffHr < 1) return 'Just posted';
  if (diffHr < 24) return `${diffHr}h ago`;
  const days = Math.floor(diffHr / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function formatSourceLabel(source: string): string {
  const map: Record<string, string> = {
    remotive: 'Remotive',
    arbeitnow: 'Arbeitnow',
    remoteok: 'RemoteOK',
    themuse: 'The Muse',
    jsearch: 'Google Jobs',
    adzuna: 'Adzuna',
  };
  return map[source] || source;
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
  const initialTab = searchParams.get('tab');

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
  const [settingsOpen, setSettingsOpen] = useState(initialTab === 'settings');
  const [pendingMatcherState, setPendingMatcherState] = useState<boolean | null>(null);

  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'saved'>('all');
  const [sortBy, setSortBy] = useState<'relevant' | 'latest'>('relevant');
  const [searchText, setSearchText] = useState('');

  // Editable preference override inputs
  const [roleDraft, setRoleDraft] = useState('');
  const [locationDraft, setLocationDraft] = useState('');

  const notifyBellRefresh = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cvez:notifications-updated'));
    }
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
        setRoleDraft(res.preferences?.preferredRole || '');
        setLocationDraft(res.preferences?.preferredLocation || '');

        if (!res.preferences?.enabled) {
          setSettingsOpen(true);
        }

        // Select first job on desktop if none selected and no deep link pending
        if (!deepLinkedJobId && res.jobs?.length > 0) {
          setSelectedJob((prev) => {
            if (prev) {
              const updated = res.jobs.find((j) => j.id === prev.id);
              return updated || res.jobs[0];
            }
            return res.jobs[0];
          });
        }
      } catch (err: any) {
        toastError('Could not load jobs', err?.message);
      } finally {
        setLoading(false);
      }
    },
    [sortBy, filterTab, searchText, deepLinkedJobId]
  );

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Handle deep link from email notification or navbar bell (?jobId=...)
  useEffect(() => {
    if (!deepLinkedJobId) return;
    let active = true;
    (async () => {
      try {
        const res = await api.get<{ job: MatchedJob }>(`/api/jobs/${encodeURIComponent(deepLinkedJobId)}`);
        if (!active || !res.job) return;
        setSelectedJob(res.job);
        setMobileDetailOpen(true);
        setJobs((prev) => {
          const exists = prev.some((j) => j.id === res.job.id);
          if (exists) {
            return prev.map((j) => (j.id === res.job.id ? res.job : j));
          }
          return [res.job, ...prev];
        });
        notifyBellRefresh();
      } catch {
        // Non-fatal if job was deleted
      }
    })();
    return () => {
      active = false;
    };
  }, [deepLinkedJobId]);

  const handlePatchPreferences = async (
    patch: Partial<Omit<JobAlertPreferences, 'userId' | 'lastFetchedAt' | 'lastEmailedAt'>>,
    toastMsg?: string
  ) => {
    setSavingPrefs(true);
    try {
      const res = await api.patch<{
        preferences: JobAlertPreferences;
        syncSummary?: { syncedCount: number; newCount: number; emailedCount: number } | null;
      }>('/api/jobs/preferences', patch);

      setPreferences(res.preferences);
      if (toastMsg) {
        toastSuccess('Preferences updated', toastMsg);
      }
      if (res.syncSummary && res.syncSummary.newCount > 0) {
        toastInfo(
          `${res.syncSummary.newCount} new job match${res.syncSummary.newCount > 1 ? 'es' : ''} found!`,
          'Matched to your active CV profile.'
        );
      }
      notifyBellRefresh();
      await fetchDashboard({ silent: true });
    } catch (err: any) {
      toastError('Update failed', err?.message);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleManualSync = async () => {
    if (cvs.length === 0) {
      toastInfo('Create a CV first', 'Add at least one CV so we know your skills and location.');
      router.push('/cv/new');
      return;
    }

    setSyncing(true);
    try {
      const res = await api.post<{
        syncedCount: number;
        newCount: number;
        emailedCount: number;
      }>('/api/jobs/sync', {});

      if (res.newCount > 0) {
        toastSuccess(
          `Found ${res.newCount} new matched job${res.newCount > 1 ? 's' : ''}!`,
          res.emailedCount > 0 ? 'An alert email was also dispatched to your inbox.' : undefined
        );
      } else if (res.syncedCount > 0) {
        toastInfo('Jobs up to date', `Refreshed ${res.syncedCount} relevant listings for your CV.`);
      } else {
        toastInfo('No new jobs found right now', 'Try adjusting your role or enabling Remote jobs.');
      }

      notifyBellRefresh();
      await fetchDashboard({ silent: true });
    } catch (err: any) {
      toastError('Refresh failed', err?.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleSelectJob = async (job: MatchedJob, openSheetOnMobile = true) => {
    setSelectedJob(job);
    if (openSheetOnMobile) setMobileDetailOpen(true);

    if (!job.isRead) {
      // Optimistic mark read
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isRead: true } : j)));
      setCounts((prev) => ({ ...prev, unread: Math.max(0, prev.unread - 1) }));
      try {
        await api.get(`/api/jobs/${job.id}`);
        notifyBellRefresh();
      } catch {
        // Ignore non-critical read error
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
      toastSuccess('Job removed', 'It will stay hidden from future matches.');
      notifyBellRefresh();
    } catch (err: any) {
      toastError('Delete failed', err?.message);
      fetchDashboard({ silent: true });
    }
  };

  const handleSaveOverridesAndFind = async () => {
    setSavingPrefs(true);
    try {
      await api.patch('/api/jobs/preferences', {
        enabled: true,
        preferredRole: roleDraft.trim() || null,
        preferredLocation: locationDraft.trim() || null,
      });
      await handleManualSync();
    } catch (err: any) {
      toastError('Could not save preferences', err?.message);
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading && !preferences) {
    return (
      <div className="py-24 flex justify-center">
        <Spinner size="lg" withLogo label="Loading your job opportunities..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* TOP CONTROL BAR */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-[0_1px_3px_0_rgb(15_23_42/0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="h-5 w-5 sm:h-6 sm:w-6 text-primary-600 dark:text-primary-400" />
                <span>CV-Matched Jobs</span>
              </h1>
              <Badge variant={preferences?.enabled ? 'success' : 'outline'} className="text-[11px]">
                {preferences?.enabled ? 'Matcher Active' : 'Paused'}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {profileSummary
                ? `Matching "${profileSummary.cvTitle}" · ${profileSummary.role} (${profileSummary.location})`
                : 'Automatically finds live jobs matching your active CV location and skills.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Master On/Off Switch */}
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Job Alerts
              </span>
              <ToggleSwitch
                label="Toggle CV Job Alerts"
                checked={Boolean(preferences?.enabled)}
                disabled={savingPrefs || cvs.length === 0}
                onChange={(val) => setPendingMatcherState(val)}
              />
            </div>

            {/* Quick Email Toggle Pill */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
              <Mail className="h-3.5 w-3.5 text-primary-500" />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">Emails</span>
              <ToggleSwitch
                label="Toggle Email Notifications"
                checked={Boolean(preferences?.emailNotifications)}
                disabled={savingPrefs}
                onChange={(val) =>
                  handlePatchPreferences(
                    { emailNotifications: val },
                    val ? 'Email notifications enabled' : 'Email notifications muted'
                  )
                }
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSettingsOpen((v) => !v)}
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            >
              Settings
            </Button>

            <Button
              variant="primary"
              size="sm"
              loading={syncing}
              onClick={handleManualSync}
              leftIcon={<RefreshCw className={cn('h-4 w-4', syncing && 'animate-spin')} />}
            >
              Find Jobs Now
            </Button>
          </div>
        </div>

        {/* EXPANDABLE SETTINGS & ACTIVE CV PANEL */}
        {settingsOpen && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-5 animate-in fade-in">
            {cvs.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-amber-800 dark:text-amber-300">
                  Create your first CV so our matcher can automatically extract your target role, skills, and city.
                </div>
                <Link href="/cv/new">
                  <Button size="sm" variant="primary">Create CV</Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Active CV selector */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="active-cv-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Active CV for Job Matching
                    </label>
                    <select
                      id="active-cv-select"
                      value={preferences?.activeCvId || cvs[0]?.id || ''}
                      disabled={savingPrefs}
                      onChange={(e) =>
                        handlePatchPreferences(
                          { activeCvId: e.target.value },
                          'Switched active CV for job matching'
                        )
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      {cvs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Role Override */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="preferred-role-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Target Role Override (optional)
                    </label>
                    <input
                      id="preferred-role-input"
                      type="text"
                      value={roleDraft}
                      onChange={(e) => setRoleDraft(e.target.value)}
                      placeholder={profileSummary?.role || 'e.g. Frontend Developer'}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  {/* Location Override */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="preferred-location-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Preferred City / Country (optional)
                    </label>
                    <input
                      id="preferred-location-input"
                      type="text"
                      value={locationDraft}
                      onChange={(e) => setLocationDraft(e.target.value)}
                      placeholder={profileSummary?.location || 'e.g. Lahore, UK, Remote'}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>

                {/* Preferences toggles + Frequency + Save button */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                      <ToggleSwitch
                        label="In-tool notifications"
                        checked={Boolean(preferences?.inAppNotifications)}
                        disabled={savingPrefs}
                        onChange={(val) => handlePatchPreferences({ inAppNotifications: val })}
                      />
                      <Bell className="h-3.5 w-3.5 text-slate-400" />
                      <span>In-App Alerts</span>
                    </label>

                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                      <ToggleSwitch
                        label="Remote jobs only"
                        checked={Boolean(preferences?.remoteOnly)}
                        disabled={savingPrefs}
                        onChange={(val) => handlePatchPreferences({ remoteOnly: val })}
                      />
                      <Globe className="h-3.5 w-3.5 text-slate-400" />
                      <span>Remote Only</span>
                    </label>

                    <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                      <button
                        type="button"
                        onClick={() => handlePatchPreferences({ frequency: 'daily' }, 'Set to Daily Digest')}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                          preferences?.frequency !== 'instant'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        )}
                      >
                        Daily Email Digest
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePatchPreferences({ frequency: 'instant' }, 'Set to Instant Alerts')}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                          preferences?.frequency === 'instant'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        )}
                      >
                        Instant Alerts
                      </button>
                    </div>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    loading={savingPrefs || syncing}
                    onClick={handleSaveOverridesAndFind}
                    leftIcon={<Sparkles className="h-4 w-4 text-primary-600" />}
                  >
                    Save & Refresh Matches
                  </Button>
                </div>

                {/* Extracted Skills Preview */}
                {profileSummary && profileSummary.skills.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">
                      Matching keywords from CV:
                    </span>
                    {profileSummary.skills.slice(0, 10).map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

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
              placeholder="Filter role, company, skill..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'relevant' ? 'latest' : 'relevant'))}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-primary-500" />
            <span>{sortBy === 'relevant' ? 'Best Match' : 'Latest'}</span>
          </button>
        </div>
      </div>

      {/* MAIN JOBS AREA */}
      {jobs.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-10">
          <EmptyState
            title={
              preferences?.enabled
                ? 'No jobs match this view yet'
                : 'Turn On CV Job Matcher'
            }
            description={
              preferences?.enabled
                ? 'Click "Find Jobs Now" to scan live job boards using your active CV skills and location.'
                : 'Enable the Job Alerts toggle above to automatically discover opportunities matched to your CV and receive notifications.'
            }
            actionLabel={preferences?.enabled ? 'Find Matching Jobs' : 'Enable & Find Jobs'}
            onAction={
              preferences?.enabled
                ? handleManualSync
                : () => setPendingMatcherState(true)
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT LIST */}
          <div className="lg:col-span-5 space-y-3">
            {jobs.map((job) => {
              const isSelected = selectedJob?.id === job.id;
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
                      : 'border-slate-200/90 dark:border-slate-800 hover:border-primary-300 dark:hover:border-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0 overflow-hidden font-bold text-sm text-primary-600">
                        {job.companyLogo ? (
                          <img src={job.companyLogo} alt={job.company} className="w-full h-full object-contain p-1 bg-white" />
                        ) : (
                          job.company.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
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
                      variant={job.matchScore >= 75 ? 'success' : job.matchScore >= 50 ? 'primary' : 'outline'}
                      className="text-[11px] shrink-0 font-bold"
                    >
                      {job.matchScore}% Match
                    </Badge>
                  </div>

                  {job.matchedSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {job.matchedSkills.slice(0, 4).map((skill) => (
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
                    <div className="flex items-center gap-2 truncate">
                      <span>{formatPostedAgo(job.postedAt)}</span>
                      <span>·</span>
                      <span>{formatSourceLabel(job.source)}</span>
                      {job.salary && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium truncate">
                            {job.salary}
                          </span>
                        </>
                      )}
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
          </div>

          {/* RIGHT DESKTOP STICKY DETAIL PANE */}
          <div className="hidden lg:block lg:col-span-7 sticky top-20">
            {selectedJob ? (
              <JobDetailCard
                job={selectedJob}
                activeCvId={preferences?.activeCvId || cvs[0]?.id || null}
                onToggleSave={() => handleToggleSave(selectedJob)}
                onDelete={() => handleDeleteJob(selectedJob.id)}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-500">
                Select any job opportunity on the left to inspect its full description and apply.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOBILE SLIDE-UP JOB DETAIL SHEET */}
      {mobileDetailOpen && selectedJob && (
        <div
          className="fixed inset-0 z-[70] lg:hidden flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-md overscroll-contain animate-in fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDetailOpen(false);
          }}
        >
          <div className="w-full max-w-xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border-t sm:border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Job Description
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
            <div className="overflow-y-auto p-4 sm:p-6">
              <JobDetailCard
                job={selectedJob}
                activeCvId={preferences?.activeCvId || cvs[0]?.id || null}
                onToggleSave={() => handleToggleSave(selectedJob)}
                onDelete={() => handleDeleteJob(selectedJob.id)}
                embedded
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirm Job Matcher On/Off Dialog */}
      <ConfirmDialog
        isOpen={pendingMatcherState !== null}
        onClose={() => setPendingMatcherState(null)}
        onConfirm={async () => {
          if (pendingMatcherState === null) return;
          const nextVal = pendingMatcherState;
          await handlePatchPreferences(
            { enabled: nextVal },
            nextVal ? 'Job Matcher enabled!' : 'Job Matcher paused.'
          );
          setPendingMatcherState(null);
        }}
        loading={savingPrefs}
        variant={pendingMatcherState === false ? 'warning' : 'primary'}
        title={pendingMatcherState ? 'Turn On Job Matcher?' : 'Turn Off Job Matcher?'}
        message={
          pendingMatcherState
            ? 'Match live jobs based on your active CV.'
            : 'Pause automatic job matching and alerts.'
        }
        confirmLabel={pendingMatcherState ? 'Turn On' : 'Turn Off'}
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
  return (
    <div
      className={cn(
        'space-y-5',
        !embedded &&
          'rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm max-h-[calc(100vh-7rem)] overflow-y-auto'
      )}
    >
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={job.matchScore >= 75 ? 'success' : 'primary'} className="text-xs font-bold">
                {job.matchScore}% CV Match
              </Badge>
              {job.isRemote && (
                <Badge variant="outline" className="text-xs">
                  Remote
                </Badge>
              )}
              <span className="text-xs text-slate-400">{formatSourceLabel(job.source)}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white leading-snug">
              {job.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Building2 className="h-4 w-4 text-slate-400" />
                {job.company}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                {job.location}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Clock className="h-4 w-4" />
                {formatPostedAgo(job.postedAt)}
              </span>
              {job.salary && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <DollarSign className="h-4 w-4" />
                  {job.salary}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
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
            >
              Apply Directly
            </Button>
          </a>

          {activeCvId && (
            <Link href={`/cv/${activeCvId}/editor`}>
              <Button variant="outline" leftIcon={<FileText className="h-4 w-4" />}>
                Tailor My CV
              </Button>
            </Link>
          )}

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
            Delete
          </Button>
        </div>
      </div>

      {/* Why It Matches Box */}
      <div className="p-4 rounded-2xl bg-primary-50/70 dark:bg-primary-950/30 border border-primary-200/70 dark:border-primary-800/60 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-primary-700 dark:text-primary-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{job.matchReason || 'Matches your CV profile'}</span>
        </div>
        {job.matchedSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {job.matchedSkills.map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-primary-200/60 dark:border-primary-800/50 text-xs font-medium text-primary-700 dark:text-primary-300"
              >
                ✓ {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Full Clean Description */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Full Job Description</h3>
        <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line break-words">
          {job.description || 'Open the application link above to review full details on the employer page.'}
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
          <Spinner size="lg" withLogo label="Loading job matches..." />
        </div>
      }
    >
      <JobsPageContent />
    </Suspense>
  );
}

