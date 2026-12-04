'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Spinner } from '@/components/ui/spinner';
import { PaginationBar } from '@/components/ui/pagination-bar';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { TemplatePreviewFrame } from '@/components/features/cv/template-preview-frame';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import {
  FileText,
  Edit2,
  Eye,
  Plus,
  Search,
  Camera,
  Trash2,
  CheckCircle2,
  EyeOff,
  FileUp,
} from 'lucide-react';

interface TemplateAdminItem {
  id: string;
  templateKey: string;
  name: string;
  description: string;
  category: string;
  thumbnailUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  cvCount: number;
  isImported?: boolean;
  supportsPhoto?: boolean;
  columns?: number;
}

type StatusFilter = 'all' | 'active' | 'inactive' | 'imported';

export default function AdminTemplatesPage() {
  const [templates, setTemplates] = useState<TemplateAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [capturingId, setCapturingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<TemplateAdminItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const PAGE_SIZE = 12;

  const fetchTemplates = async () => {
    try {
      const res = await apiClient<{ templates: TemplateAdminItem[] }>(
        '/api/admin/templates'
      );
      if (res?.templates) {
        setTemplates(res.templates);
      }
    } catch (err: any) {
      toastError('Failed to load templates', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, categoryFilter]);

  const handleToggle = async (tpl: TemplateAdminItem) => {
    setTogglingId(tpl.id);
    const nextState = !tpl.isActive;
    try {
      const res = await apiClient.post<{
        template: { id: string; isActive: boolean };
      }>(`/api/admin/templates/${encodeURIComponent(tpl.id)}/toggle`, {
        isActive: nextState,
      });
      const updatedId = res.data?.template?.id || tpl.id;
      setTemplates((prev) =>
        prev.map((item) =>
          item.templateKey === tpl.templateKey
            ? { ...item, id: updatedId, isActive: nextState }
            : item
        )
      );
      toastSuccess(
        nextState ? 'Template Turned ON' : 'Template Turned OFF',
        `${tpl.name} is now ${nextState ? 'visible on the main site' : 'hidden from users'}.`
      );
    } catch (err: any) {
      toastError('Toggle failed', err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCaptureThumbnail = async (tpl: TemplateAdminItem) => {
    setCapturingId(tpl.id);
    try {
      const res = await apiClient.post<{
        captured: boolean;
        thumbnailUrl: string | null;
      }>(`/api/admin/templates/${encodeURIComponent(tpl.id)}/capture-thumbnail`);
      if (res.data?.captured && res.data.thumbnailUrl) {
        setTemplates((prev) =>
          prev.map((item) =>
            item.templateKey === tpl.templateKey
              ? { ...item, thumbnailUrl: res.data!.thumbnailUrl }
              : item
          )
        );
        toastSuccess(
          'Thumbnail Captured',
          `Display preview image updated for ${tpl.name}.`
        );
      } else {
        toastError(
          'Capture skipped',
          'Browser screenshot unavailable here — live preview frame remains active.'
        );
      }
    } catch (err: any) {
      toastError('Thumbnail capture failed', err.message);
    } finally {
      setCapturingId(null);
    }
  };

  const handleDeleteImported = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(
        `/api/admin/templates/${encodeURIComponent(deleteTarget.id)}`
      );
      setTemplates((prev) =>
        prev.filter((t) => t.templateKey !== deleteTarget.templateKey)
      );
      toastSuccess('Template Deleted', `${deleteTarget.name} was removed.`);
      setDeleteTarget(null);
    } catch (err: any) {
      toastError('Delete failed', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const categories = [
    'All',
    ...Array.from(new Set(templates.map((t) => t.category).filter(Boolean))).sort(),
  ];

  const totalCount = templates.length;
  const activeCount = templates.filter((t) => t.isActive).length;
  const inactiveCount = totalCount - activeCount;
  const importedCount = templates.filter((t) => t.isImported).length;

  const filtered = templates.filter((tpl) => {
    if (statusFilter === 'active' && !tpl.isActive) return false;
    if (statusFilter === 'inactive' && tpl.isActive) return false;
    if (statusFilter === 'imported' && !tpl.isImported) return false;
    if (categoryFilter !== 'All' && tpl.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${tpl.name} ${tpl.templateKey} ${tpl.category} ${tpl.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const displayed = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            Templates Control Center
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Turn any template ON or OFF site-wide, import new Word (.docx) layouts, and refresh thumbnails.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/admin/settings">
            <Button size="sm" variant="outline">
              Bulk Controls
            </Button>
          </Link>
          <Link href="/admin/templates/import">
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Import .docx Template
            </Button>
          </Link>
        </div>
      </div>

      {/* Live Inventory Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            key: 'all' as StatusFilter,
            label: 'Total Catalog',
            value: totalCount,
            icon: FileText,
            tone: 'text-primary-400',
          },
          {
            key: 'active' as StatusFilter,
            label: 'Active (ON)',
            value: activeCount,
            icon: CheckCircle2,
            tone: 'text-emerald-400',
          },
          {
            key: 'inactive' as StatusFilter,
            label: 'Hidden (OFF)',
            value: inactiveCount,
            icon: EyeOff,
            tone: 'text-rose-400',
          },
          {
            key: 'imported' as StatusFilter,
            label: 'Word Imports',
            value: importedCount,
            icon: FileUp,
            tone: 'text-amber-400',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          const isSelected = statusFilter === stat.key;
          return (
            <button
              key={stat.key}
              type="button"
              onClick={() => setStatusFilter(stat.key)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-slate-800/90 border-primary-500 ring-1 ring-primary-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.tone}`} />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-white mt-1">
                {stat.value}
              </div>
            </button>
          );
        })}
      </div>

      {/* Search + Category Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            placeholder="Search by template name, key, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-slate-900 border-slate-800 text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : displayed.length === 0 ? (
        <Card className="p-10 bg-slate-900 border-slate-800 text-center space-y-2">
          <p className="text-sm font-semibold text-white">No templates match this filter</p>
          <p className="text-xs text-slate-400">
            Clear your search or switch status filter to view all templates.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
          {displayed.map((tpl) => (
            <Card
              key={tpl.templateKey}
              className={`p-3 sm:p-4 bg-slate-900 border flex flex-col justify-between transition-all ${
                tpl.isActive
                  ? 'border-slate-800 hover:border-slate-700'
                  : 'border-rose-900/60 bg-slate-900/60 opacity-85'
              }`}
            >
              <div className="space-y-3">
                {/* Preview Thumbnail */}
                <div className="relative aspect-[1/1.38] w-full rounded-xl overflow-hidden bg-white border border-slate-800">
                  <TemplatePreviewFrame
                    templateKey={tpl.templateKey}
                    thumbnailUrl={tpl.thumbnailUrl}
                  />
                  <div className="absolute top-1.5 left-1.5 right-1.5 flex flex-wrap justify-between gap-1 pointer-events-none">
                    <Badge
                      variant={tpl.isImported ? 'primary' : 'outline'}
                      className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 backdrop-blur-sm ${
                        tpl.isImported
                          ? 'bg-primary-600/90 text-white border-0'
                          : 'bg-slate-900/85 text-slate-200 border-slate-700'
                      }`}
                    >
                      {tpl.isImported ? 'Imported Word' : tpl.category}
                    </Badge>
                    <Badge
                      variant={tpl.isActive ? 'success' : 'danger'}
                      className="text-[9px] sm:text-[10px] px-1.5 py-0.5"
                    >
                      {tpl.isActive ? 'ON' : 'OFF'}
                    </Badge>
                  </div>
                </div>

                {/* Title + Meta */}
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                    {tpl.name}
                  </h3>
                  <div className="flex items-center justify-between text-[10px] sm:text-xs text-slate-400 mt-0.5 gap-2">
                    <span className="font-mono truncate">{tpl.templateKey}</span>
                    <span className="shrink-0">{tpl.cvCount} CVs</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 mt-3 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={tpl.isActive}
                      onChange={() => handleToggle(tpl)}
                      disabled={togglingId === tpl.id}
                    />
                    <span className="text-[11px] font-medium text-slate-300">
                      {tpl.isActive ? 'Live' : 'Hidden'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCaptureThumbnail(tpl)}
                      disabled={capturingId === tpl.id}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Capture / Refresh Thumbnail Image"
                    >
                      {capturingId === tpl.id ? (
                        <Spinner size="sm" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <Link
                      href={`/templates/${tpl.templateKey}/preview`}
                      target="_blank"
                    >
                      <button
                        type="button"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Open Public Preview"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </Link>
                    {tpl.isImported && tpl.cvCount === 0 && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tpl)}
                        className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-rose-950/60 transition-colors cursor-pointer"
                        title="Delete Imported Template"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <Link
                  href={`/admin/templates/${encodeURIComponent(tpl.id)}`}
                  className="block"
                >
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full text-slate-200 border-slate-700 hover:bg-slate-800 text-xs"
                    leftIcon={<Edit2 className="h-3.5 w-3.5" />}
                  >
                    Edit Details
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {filtered.length > PAGE_SIZE && (
        <PaginationBar
          currentPage={currentPage}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={(page) => {
            setCurrentPage(page);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteImported}
        title="Delete Imported Template"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" (${deleteTarget.templateKey})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Template"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
