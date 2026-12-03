'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Logo } from '@/components/ui/logo';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { CvRenderer } from '@/lib/renderer/CvRenderer';
import { CvDownloadDropdown, type CvDownloadFormat } from '@/components/features/cv/cv-download-dropdown';
import { apiClient, triggerBlobDownload } from '@/lib/api-client';
import { toastError, toastSuccess } from '@/components/ui/toast';
import {
  AlertCircle,
  ArrowRight,
  Globe,
  Share2,
} from 'lucide-react';

interface PublicCvData {
  cv: {
    title: string;
    template_key: string;
    data: any;
    config: any;
    template_name: string;
    allowPdf?: boolean;
    hideContact?: boolean;
  };
  user: {
    fullName: string;
    avatarUrl: string | null;
  };
}

export default function PublicCvPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cvInfo, setCvInfo] = useState<PublicCvData | null>(null);
  const [downloadingFmt, setDownloadingFmt] = useState<CvDownloadFormat | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [scaledHeight, setScaledHeight] = useState<number | null>(null);

  useEffect(() => {
    async function loadPublicCv() {
      try {
        const res = await apiClient<PublicCvData>(`/api/cv/public/${slug}`);
        if (res?.cv) {
          setCvInfo(res);
        } else {
          setError('This CV is private or no longer available.');
        }
      } catch (err: any) {
        setError(err?.message || 'CV not found or this share link has expired.');
      } finally {
        setLoading(false);
      }
    }
    loadPublicCv();
  }, [slug]);

  // Responsive A4 fit scaling on mobile & tablet screens without horizontal clipping
  useEffect(() => {
    const stageEl = stageRef.current;
    const docEl = docRef.current;
    if (!stageEl || !docEl) return;

    const recalc = () => {
      const availWidth = stageEl.clientWidth;
      const targetWidth = 794;
      const nextScale = availWidth > 0 ? Math.min(1, availWidth / targetWidth) : 1;
      setScale(nextScale);
      const naturalH = docEl.scrollHeight || 1123;
      setScaledHeight(Math.ceil(naturalH * nextScale));
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(stageEl);
    ro.observe(docEl);
    return () => ro.disconnect();
  }, [cvInfo]);

  const handlePublicDownload = async (format: CvDownloadFormat) => {
    if (!cvInfo) return;
    setDownloadingFmt(format);

    try {
      const res = await fetch(`/api/cv/public/${slug}/export/${format}`, {
        method: 'GET',
        cache: 'no-store',
      });

      if (!res.ok) {
        let errMessage = `Failed to download ${format.toUpperCase()}.`;
        try {
          const errJson = await res.json();
          if (errJson?.error?.message) errMessage = errJson.error.message;
        } catch {
          // ignore non-json error body
        }
        throw new Error(errMessage);
      }

      const blob = await res.blob();
      const safeName = (cvInfo.cv.title || 'resume').replace(/[^a-zA-Z0-9_-]/g, '_');
      triggerBlobDownload(blob, `${safeName}.${format}`);
      toastSuccess(`Downloaded ${format.toUpperCase()}`, `Saved ${safeName}.${format}`);
    } catch (err: any) {
      toastError('Download failed', err?.message || `Could not export as .${format}`);
    } finally {
      setDownloadingFmt(null);
    }
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: cvInfo?.cv.title || 'Shared CV', url });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toastSuccess('Link copied', 'Public resume link copied to clipboard.');
    } catch {
      toastError('Copy failed', 'Please copy the URL from your browser address bar.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 space-y-4">
        <Spinner size="lg" className="text-primary-600" />
        <p className="text-sm font-medium text-slate-500">Loading public CV preview...</p>
      </div>
    );
  }

  if (error || !cvInfo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-center space-y-4">
        <div className="h-16 w-16 rounded-full bg-rose-100 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Public Link Unavailable
        </h1>
        <p className="text-sm text-slate-500 max-w-md">
          {error || 'This CV may have been unpublished by its owner or the URL is invalid.'}
        </p>
        <Link href="/">
          <Button variant="primary">Create Your Free CV</Button>
        </Link>
      </div>
    );
  }

  const downloadsAllowed = cvInfo.cv.allowPdf !== false;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Banner Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-8 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Logo size="sm" href="/" />
          <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-slate-200 dark:border-slate-800 min-w-0">
            <Globe className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px] lg:max-w-xs">
              {cvInfo.cv.title || 'Shared Resume'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyShareLink}
            leftIcon={<Share2 className="h-3.5 w-3.5" />}
            className="text-xs"
            title="Copy or Share Public Link"
          >
            <span className="hidden md:inline">Share</span>
          </Button>

          {downloadsAllowed && (
            <CvDownloadDropdown
              variant="primary"
              size="sm"
              label="Download"
              loadingFormat={downloadingFmt}
              onSelectFormat={handlePublicDownload}
              className="text-xs sm:text-sm"
            />
          )}

          <Link href="/register" className="hidden sm:inline-flex">
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              className="text-xs sm:text-sm"
            >
              Create Free CV
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Responsive Scaled CV View Area */}
      <main className="flex-1 px-2.5 sm:px-6 lg:px-8 py-4 sm:py-8 flex justify-center items-start">
        <div ref={stageRef} className="w-full max-w-[794px] flex justify-center">
          <div
            className="relative overflow-hidden shadow-2xl rounded-sm border border-slate-200 dark:border-slate-800 bg-white"
            style={{
              width: `${Math.round(794 * scale)}px`,
              height: scaledHeight ? `${scaledHeight}px` : 'auto',
            }}
          >
            <div
              ref={docRef}
              className="bg-white"
              style={{
                width: '794px',
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
              <CvRenderer
                templateKey={cvInfo.cv.template_key}
                data={cvInfo.cv.data}
                config={cvInfo.cv.config}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Bottom Footer */}
      <footer className="py-4 px-4 text-center border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-center gap-2">
        <span>
          Shared live via <strong className="text-slate-800 dark:text-slate-200">CV-EZ</strong> — Free ATS-ready CV builder.
        </span>
        <Link href="/register" className="text-primary-600 dark:text-primary-400 font-semibold hover:underline">
          Build yours free &rarr;
        </Link>
      </footer>
    </div>
  );
}
