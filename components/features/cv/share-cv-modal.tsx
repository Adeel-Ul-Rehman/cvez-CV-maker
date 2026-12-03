'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { apiClient } from '@/lib/api-client';
import { shareViaNativeSheet } from '@/lib/mobile-share';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { Copy, ExternalLink, Globe, Share2 } from 'lucide-react';

export interface ShareCvModalTarget {
  id: string;
  title: string;
  isPublic: boolean;
  publicSlug: string | null;
  publicAllowPdf?: boolean;
  publicHideContact?: boolean;
}

interface ShareCvModalProps {
  isOpen: boolean;
  onClose: () => void;
  cv: ShareCvModalTarget | null;
  onUpdated: (patch: {
    isPublic: boolean;
    publicSlug: string | null;
    publicAllowPdf?: boolean;
    publicHideContact?: boolean;
  }) => void;
}

export function ShareCvModal({ isOpen, onClose, cv, onUpdated }: ShareCvModalProps) {
  const [toggling, setToggling] = useState(false);
  const [updatingPref, setUpdatingPref] = useState(false);

  if (!cv) return null;

  const shareUrl =
    typeof window !== 'undefined' && cv.isPublic && cv.publicSlug
      ? `${window.location.origin}/cv/public/${cv.publicSlug}`
      : '';

  const allowDownloads = cv.publicAllowPdf !== false;
  const hideContact = Boolean(cv.publicHideContact);

  const handleToggleShare = async () => {
    setToggling(true);
    try {
      if (!cv.isPublic) {
        const res = await apiClient.post<{ is_public: boolean; public_slug: string }>(
          `/api/cv/${cv.id}/share`
        );
        const nextSlug = res.public_slug || res.data?.public_slug || null;
        onUpdated({ isPublic: true, publicSlug: nextSlug });
        toastSuccess('Public link enabled');
      } else {
        await apiClient.delete(`/api/cv/${cv.id}/share`);
        onUpdated({ isPublic: false, publicSlug: null });
        toastSuccess('Public link disabled');
      }
    } catch (err: any) {
      toastError('Failed to update share link', err?.message || 'Please try again.');
    } finally {
      setToggling(false);
    }
  };

  const handleToggleConfigPref = async (key: 'publicAllowPdf' | 'publicHideContact', val: boolean) => {
    setUpdatingPref(true);
    try {
      await apiClient.patch(`/api/cv/${cv.id}`, {
        config: { [key]: val },
      });
      onUpdated({
        isPublic: cv.isPublic,
        publicSlug: cv.publicSlug,
        publicAllowPdf: key === 'publicAllowPdf' ? val : cv.publicAllowPdf,
        publicHideContact: key === 'publicHideContact' ? val : cv.publicHideContact,
      });
      toastSuccess('Updated');
    } catch (err: any) {
      toastError('Update failed', err?.message || 'Could not save setting.');
    } finally {
      setUpdatingPref(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toastSuccess('Link copied');
    } catch {
      toastError('Copy failed');
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl) return;
    const shared = await shareViaNativeSheet({
      title: `${cv.title} — CV`,
      url: shareUrl,
    });
    if (!shared) {
      await handleCopy();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Share Link"
      backdropClassName="backdrop-blur-md bg-transparent"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Globe className={`h-4 w-4 shrink-0 ${cv.isPublic ? 'text-emerald-500' : 'text-slate-400'}`} />
            <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              Public Access
            </span>
          </div>
          <Switch checked={cv.isPublic} onChange={handleToggleShare} disabled={toggling} />
        </div>

        {cv.isPublic && shareUrl && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input value={shareUrl} readOnly className="font-mono text-xs select-all" />
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  leftIcon={<Copy className="h-3.5 w-3.5" />}
                  className="flex-1 sm:flex-initial"
                >
                  Copy
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleNativeShare}
                  leftIcon={<Share2 className="h-3.5 w-3.5" />}
                  className="flex-1 sm:flex-initial"
                >
                  Share
                </Button>
                <a href={shareUrl} target="_blank" rel="noreferrer">
                  <Button variant="ghost" size="sm" leftIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                    Open
                  </Button>
                </a>
              </div>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/60 dark:bg-slate-900/50">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-100">
                  Allow Downloads
                </span>
                <Switch
                  checked={allowDownloads}
                  disabled={updatingPref}
                  onChange={(checked) => handleToggleConfigPref('publicAllowPdf', checked)}
                />
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-100">
                  Hide Email &amp; Phone
                </span>
                <Switch
                  checked={hideContact}
                  disabled={updatingPref}
                  onChange={(checked) => handleToggleConfigPref('publicHideContact', checked)}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
