'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import { ShieldCheck, AlertTriangle, CheckCircle2, RefreshCw, Wrench } from 'lucide-react';

interface AtsIssue {
  severity: 'low' | 'medium' | 'high';
  category: string;
  message: string;
  suggestion: string;
}

interface AtsReport {
  overallScore: number;
  issues: AtsIssue[];
  strengths: string[];
}

interface AtsCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  cvId?: string;
  cvData?: any;
}

export function AtsCheckModal({ isOpen, onClose, cvId, cvData }: AtsCheckModalProps) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<AtsReport | null>(null);

  const handleRunCheck = async () => {
    setLoading(true);
    try {
      const payload = cvId ? { cvId } : { data: cvData };
      const res = await apiClient.post<{
        report: AtsReport;
        provider: string;
        model: string;
      }>('/api/ai/ats-check', payload);

      if (res.data?.report) {
        setReport(res.data.report);
        toastSuccess('ATS check complete', `Score: ${res.data.report.overallScore}/100`);
      }
    } catch (err: any) {
      toastError(err.message || 'ATS verification failed');
    } finally {
      setLoading(false);
    }
  };

  const getScoreTheme = (score: number) => {
    if (score >= 80) {
      return {
        ring: 'text-emerald-600 dark:text-emerald-400',
        stroke: '#10b981',
        badge: 'success' as const,
        label: 'Strong ATS Fit',
      };
    }
    if (score >= 60) {
      return {
        ring: 'text-amber-600 dark:text-amber-400',
        stroke: '#f59e0b',
        badge: 'warning' as const,
        label: 'Good, Needs Polish',
      };
    }
    return {
      ring: 'text-rose-600 dark:text-rose-400',
      stroke: '#f43f5e',
      badge: 'danger' as const,
      label: 'Needs Improvement',
    };
  };

  const severityOrder: Record<AtsIssue['severity'], number> = { high: 0, medium: 1, low: 2 };
  const sortedIssues = report
    ? [...report.issues].sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity])
    : [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="ATS Resume Check"
      description="Check compatibility, keywords, and formatting readiness."
      size="xl"
    >
      <div className="space-y-5">
        {!report && !loading && (
          <div className="text-center py-8 px-4 space-y-4">
            <div className="h-14 w-14 mx-auto rounded-2xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center border border-violet-200 dark:border-violet-800">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Scan Your Resume
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                Get an instant score plus clear steps to fix missing sections or weak phrasing.
              </p>
            </div>
            <Button
              variant="ai"
              size="md"
              onClick={handleRunCheck}
              loading={loading}
              leftIcon={<ShieldCheck className="h-4 w-4" />}
            >
              Run ATS Check
            </Button>
          </div>
        )}

        {loading && (
          <div className="py-12 px-4 text-center bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <Spinner size="lg" className="mx-auto text-violet-600" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Checking resume score...
            </p>
          </div>
        )}

        {!loading && report && (() => {
          const theme = getScoreTheme(report.overallScore);
          const radius = 26;
          const circumference = 2 * Math.PI * radius;
          const offset = circumference - (Math.min(100, Math.max(0, report.overallScore)) / 100) * circumference;

          return (
            <div className="space-y-5">
              {/* Clean Score Summary Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
                    <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                      <circle
                        cx="32"
                        cy="32"
                        r={radius}
                        stroke="currentColor"
                        strokeWidth="5"
                        fill="transparent"
                        className="text-slate-200 dark:text-slate-800"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r={radius}
                        stroke={theme.stroke}
                        strokeWidth="5"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        fill="transparent"
                      />
                    </svg>
                    <span className={`absolute text-lg font-extrabold ${theme.ring}`}>
                      {report.overallScore}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                        {theme.label}
                      </h3>
                      <Badge variant={theme.badge} size="sm">
                        {report.overallScore}/100
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {report.strengths.length} Passed
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {report.issues.length} To Improve
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRunCheck}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  className="w-full sm:w-auto shrink-0"
                >
                  Re-scan
                </Button>
              </div>

              {/* Strengths Grid */}
              {report.strengths.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Passed ({report.strengths.length})</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {report.strengths.map((str, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/40 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2 leading-relaxed"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{str}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Improvements List */}
              {sortedIssues.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <Wrench className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <span>Recommended Fixes ({sortedIssues.length})</span>
                  </h4>
                  <div className="space-y-2.5">
                    {sortedIssues.map((issue, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                            {issue.message}
                          </p>
                          <Badge
                            variant={
                              issue.severity === 'high'
                                ? 'danger'
                                : issue.severity === 'medium'
                                ? 'warning'
                                : 'info'
                            }
                            size="sm"
                            className="uppercase shrink-0"
                          >
                            {issue.severity}
                          </Badge>
                        </div>
                        <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <span className="font-semibold text-primary-600 dark:text-primary-400">Fix: </span>
                          {issue.suggestion}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </Modal>
  );
}
