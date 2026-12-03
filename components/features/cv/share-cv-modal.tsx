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
        toastSuccess('Public live link enabled', 'Anyone with this link can view & download your CV.');
      } else {
        await apiClient.delete(`/api/cv/${cv.id}/share`);
        onUpdated({ isPublic: false, publicSlug: null });
        toastSuccess('Public link disabled', 'This CV is now private again.');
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
      toastSuccess('Sharing settings updated');
    } catch (err: any) {
      toastError('Update failed', err?.message || 'Could not save sharing preference.');
    } finally {
      setUpdatingPref(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toastSuccess('Link copied', 'Public CV link copied to clipboard.');
    } catch {
      toastError('Copy failed', 'Select the link field and copy manually.');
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
      title="Share Public Live Link"
      description="Anyone with this link can preview and download your CV without needing an account — just like Google Drive link sharing."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-2.5">
            <Globe className={`h-5 w-5 mt-0.5 shrink-0 ${cv.isPublic ? 'text-emerald-500' : 'text-slate-400'}`} />
            <div>
              <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                Anyone with the link can view
              </p>
              <p className="text-xs text-slate-500">
                {cv.isPublic
                  ? 'Live public preview & downloads are active.'
                  : 'Currently private. Turn ON to generate a public link.'}
              </p>
            </div>
          </div>
          <Switch checked={cv.isPublic} onChange={handleToggleShare} disabled={toggling} />
        </div>

        {cv.isPublic && shareUrl && (
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input value={shareUrl} readOnly className="font-mono text-xs select-all" />
              <div className="flex items-center gap-2 shrink-0">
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

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-900/50">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Allow Viewers to Download (PDF, DOCX, PNG, JPG)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Lets anyone with the link download your CV in all formats.
                  </p>
                </div>
                <Switch
                  checked={allowDownloads}
                  disabled={updatingPref}
                  onChange={(checked) => handleToggleConfigPref('publicAllowPdf', checked)}
                />
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Hide Email &amp; Phone on Public Link
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Masks email and phone from public viewers and downloads.
                  </p>
                </div>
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

