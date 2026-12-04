'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import {
  Database,
  Image as ImageIcon,
  Sparkles,
  Mail,
  RefreshCw,
  CheckCircle2,
  EyeOff,
  Layers,
  ShieldCheck,
} from 'lucide-react';

interface SettingsPayload {
  diagnostics: {
    adminEmail: string;
    databaseConnected: boolean;
    cloudinaryConfigured: boolean;
    aiConfigured: boolean;
    smtpConfigured: boolean;
  };
  summary: {
    registryCount: number;
    seededCount: number;
    importedCount: number;
    activeTemplates: number;
    inactiveTemplates: number;
    totalUsers: number;
    verifiedUsers: number;
    totalCvs: number;
    publicCvs: number;
  };
}

export default function AdminSettingsPage() {
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningAction, setRunningAction] = useState<string | null>(null);

  const loadSettings = async () => {
    try {
      const res = await apiClient<SettingsPayload>('/api/admin/settings');
      if (res) setData(res);
    } catch (err: any) {
      toastError('Failed to load settings', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const runAction = async (
    action:
      | 'sync_registry'
      | 'enable_all_templates'
      | 'enable_imported_templates'
      | 'disable_imported_templates'
  ) => {
    setRunningAction(action);
    try {
      const res = await apiClient.post<{ message: string }>(
        '/api/admin/settings',
        { action }
      );
      toastSuccess('Updated Site Controls', res.data?.message || 'Done');
      await loadSettings();
    } catch (err: any) {
      toastError('Action failed', err.message);
    } finally {
      setRunningAction(null);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const diag = data?.diagnostics;
  const summary = data?.summary;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            Platform Settings &amp; Bulk Controls
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Monitor integrations, synchronize built-in templates with PostgreSQL, and manage site availability.
          </p>
        </div>
        <Link href="/admin/templates">
          <Button size="sm" variant="primary" leftIcon={<Layers className="h-4 w-4" />}>
            Manage Templates Grid
          </Button>
        </Link>
      </div>

      {/* System Diagnostics */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          Environment &amp; Integration Health
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'PostgreSQL DB',
              ok: Boolean(diag?.databaseConnected),
              icon: Database,
              detail: 'Live Neon Serverless',
            },
            {
              label: 'Cloudinary Storage',
              ok: Boolean(diag?.cloudinaryConfigured),
              icon: ImageIcon,
              detail: 'Auto template thumbnails',
            },
            {
              label: 'AI Providers',
              ok: Boolean(diag?.aiConfigured),
              icon: Sparkles,
              detail: 'Gemini / Groq configured',
            },
            {
              label: 'Email Dispatch',
              ok: Boolean(diag?.smtpConfigured),
              icon: Mail,
              detail: 'OTP, Alerts & Issue Mail',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.label}
                className="p-4 bg-slate-900 border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-primary-400" />
                  <Badge variant={item.ok ? 'success' : 'warning'} className="text-[10px]">
                    {item.ok ? 'Connected' : 'Missing'}
                  </Badge>
                </div>
                <p className="text-sm font-bold text-white">{item.label}</p>
                <p className="text-xs text-slate-400">{item.detail}</p>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Site Inventory Overview */}
      {summary && (
        <Card className="p-6 bg-slate-900 border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Live Site Summary
            </h2>
            <span className="text-xs text-slate-400 font-mono">
              Admin: {diag?.adminEmail}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <p className="text-xs text-slate-400">Built-In Registry</p>
              <p className="text-xl font-bold text-white mt-0.5">
                {summary.registryCount}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <p className="text-xs text-slate-400">Active ON / OFF</p>
              <p className="text-xl font-bold text-white mt-0.5">
                <span className="text-emerald-400">{summary.activeTemplates}</span>
                <span className="text-slate-500 mx-1">/</span>
                <span className="text-rose-400">{summary.inactiveTemplates}</span>
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <p className="text-xs text-slate-400">Word Imports</p>
              <p className="text-xl font-bold text-amber-400 mt-0.5">
                {summary.importedCount}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <p className="text-xs text-slate-400">Users / Total CVs</p>
              <p className="text-xl font-bold text-white mt-0.5">
                {summary.totalUsers} <span className="text-slate-500">/</span>{' '}
                {summary.totalCvs}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Bulk Template Actions */}
      <Card className="p-6 bg-slate-900 border-slate-800 space-y-5">
        <div>
          <h2 className="text-base font-bold text-white">
            Site-Wide Template Operations
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Synchronize registry rows in Neon DB or toggle template groups across all user pages.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            variant="outline"
            onClick={() => runAction('sync_registry')}
            loading={runningAction === 'sync_registry'}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            className="justify-start border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            Sync All Built-In Registry Rows to DB
          </Button>

          <Button
            variant="primary"
            onClick={() => runAction('enable_all_templates')}
            loading={runningAction === 'enable_all_templates'}
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
            className="justify-start"
          >
            Turn ALL Templates ON (Built-In + Imported)
          </Button>

          <Button
            variant="outline"
            onClick={() => runAction('enable_imported_templates')}
            loading={runningAction === 'enable_imported_templates'}
            leftIcon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
            className="justify-start border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            Turn All Imported Word Templates ON
          </Button>

          <Button
            variant="danger"
            onClick={() => runAction('disable_imported_templates')}
            loading={runningAction === 'disable_imported_templates'}
            leftIcon={<EyeOff className="h-4 w-4" />}
            className="justify-start"
          >
            Turn All Imported Word Templates OFF
          </Button>
        </div>
      </Card>
    </div>
  );
}
