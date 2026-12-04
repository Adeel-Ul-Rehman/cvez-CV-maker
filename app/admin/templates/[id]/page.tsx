'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Spinner } from '@/components/ui/spinner';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { apiClient } from '@/lib/api-client';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ArrowLeft, Save, Trash2, Camera } from 'lucide-react';

interface TemplateDetail {
  id: string;
  templateKey: string;
  name: string;
  description: string;
  category: string;
  thumbnailUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  isImported?: boolean;
}

export default function AdminTemplateEditPage() {
  const params = useParams();
  const router = useRouter();
  const templateId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Form Fields
  const [templateKey, setTemplateKey] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Modern');
  const [isActive, setIsActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(1);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [cvCount, setCvCount] = useState(0);
  const [isImported, setIsImported] = useState(false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    async function loadTemplate() {
      try {
        const res = await apiClient<{ template: TemplateDetail; cvCount: number }>(
          `/api/admin/templates/${templateId}`
        );
        if (res?.template) {
          const t = res.template;
          setTemplateKey(t.templateKey);
          setName(t.name);
          setDescription(t.description);
          setCategory(t.category);
          setIsActive(t.isActive);
          setDisplayOrder(t.displayOrder);
          setThumbnailUrl(t.thumbnailUrl || '');
          setCvCount(res.cvCount || 0);
          setIsImported(Boolean(t.isImported));
        }
      } catch (err: any) {
        toastError('Failed to load template', err.message);
      } finally {
        setLoading(false);
      }
    }
    loadTemplate();
  }, [templateId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.patch(`/api/admin/templates/${templateId}`, {
        name: name.trim(),
        description: description.trim(),
        category,
        isActive,
        displayOrder: Number(displayOrder),
        thumbnailUrl: thumbnailUrl.trim(),
      });

      toastSuccess('Template metadata updated');
      router.push('/admin/templates');
    } catch (err: any) {
      toastError('Update failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await apiClient.delete(`/api/admin/templates/${templateId}`);
      toastSuccess('Template deleted successfully');
      router.push('/admin/templates');
    } catch (err: any) {
      toastError('Delete failed', err.message);
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  const handleCaptureThumbnail = async () => {
    setCapturing(true);
    try {
      const res = await apiClient.post<{
        captured: boolean;
        thumbnailUrl: string | null;
      }>(`/api/admin/templates/${templateId}/capture-thumbnail`);
      if (res.data?.captured && res.data.thumbnailUrl) {
        setThumbnailUrl(res.data.thumbnailUrl);
        toastSuccess('Thumbnail Captured', 'Display preview image updated and saved.');
      } else {
        toastError('Capture skipped', 'Headless browser capture unavailable here.');
      }
    } catch (err: any) {
      toastError('Capture failed', err.message);
    } finally {
      setCapturing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-4">
        <Spinner size="lg" className="text-primary-500" />
        <p className="text-sm font-medium text-slate-400">Loading template configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="flex items-center gap-4">
          <Link href="/admin/templates">
            <Button size="sm" variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Templates Catalog
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-white font-display">
              Edit Template: {name}
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">Key: {templateKey} · Used by {cvCount} CVs</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="p-6 bg-slate-900 border-slate-800 text-white space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Display Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-slate-950 border-slate-800 text-white"
            />

            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { label: 'Simple', value: 'Simple' },
                { label: 'ATS', value: 'ATS' },
                { label: 'Business', value: 'Business' },
                { label: 'Modern', value: 'Modern' },
                { label: 'Classic', value: 'Classic' },
                { label: 'Creative', value: 'Creative' },
                { label: 'USA', value: 'USA' },
                { label: 'UK', value: 'UK' },
                { label: 'EU', value: 'EU' },
                { label: 'Asian', value: 'Asian' },
                { label: 'Academic', value: 'Academic' },
                { label: 'Technical', value: 'Technical' },
                { label: 'Minimal', value: 'Minimal' },
              ]}
              className="bg-slate-950 border-slate-800 text-white"
            />
          </div>

          <Textarea
            label="Description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-slate-950 border-slate-800 text-white"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <Input
              label="Display Order (Sequence)"
              type="number"
              min="1"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 1)}
              className="bg-slate-950 border-slate-800 text-white"
            />

            <div className="pt-5">
              <Switch
                label="Active for New CVs"
                helperText="Users can select this template in the creation wizard"
                checked={isActive}
                onChange={setIsActive}
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <Input
                  label="Display Thumbnail URL (Optional)"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/.../cv-maker/template-thumbnails/..."
                  className="bg-slate-950 border-slate-800 text-white font-mono text-xs"
                  helperText="Auto-populated on Word import, or click Capture to generate a fresh Cloudinary image"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={capturing}
                onClick={handleCaptureThumbnail}
                leftIcon={<Camera className="h-4 w-4" />}
                className="shrink-0 sm:mb-6 border-slate-700 text-slate-200 hover:bg-slate-800"
              >
                Capture Thumbnail
              </Button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {isImported ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={cvCount > 0}
                onClick={() => setDeleteDialogOpen(true)}
                leftIcon={<Trash2 className="h-4 w-4" />}
                title={cvCount > 0 ? 'Cannot delete while CVs are using this template' : 'Delete imported template'}
              >
                {cvCount > 0 ? `In Use (${cvCount} CVs)` : 'Delete Imported Template'}
              </Button>
            ) : (
              <span className="text-xs text-slate-400">
                Built-in registry template (use the Active switch above to turn ON/OFF)
              </span>
            )}

            <div className="flex items-center gap-3">
              <Link href="/admin/templates">
                <Button type="button" variant="ghost">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" variant="primary" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
                Save Configuration
              </Button>
            </div>
          </div>
        </Card>
      </form>

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Template"
        description={`Are you sure you want to permanently remove "${name}" (${templateKey})? This action cannot be undone.`}
        confirmLabel="Delete Template"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
