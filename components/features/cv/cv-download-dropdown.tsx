'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { ChevronDown, Download, FileImage, FileText, FileType2, Share2 } from 'lucide-react';

export type CvDownloadFormat = 'pdf' | 'docx' | 'png' | 'jpg';

interface CvDownloadDropdownProps {
  onSelectFormat: (format: CvDownloadFormat) => void | Promise<void>;
  onSharePdf?: () => void | Promise<void>;
  loading?: boolean;
  loadingFormat?: string | null;
  label?: string;
  showLabelOnMobile?: boolean;
  variant?: 'primary' | 'outline' | 'ghost' | 'secondary';
  size?: 'sm' | 'md';
  direction?: 'up' | 'down';
  align?: 'left' | 'right';
  fullWidth?: boolean;
  className?: string;
}

const FORMAT_ITEMS: { fmt: CvDownloadFormat; label: string; ext: string; icon: React.ReactNode }[] = [
  { fmt: 'pdf', label: 'PDF', ext: '.pdf', icon: <FileText className="h-4 w-4 text-rose-500" /> },
  { fmt: 'docx', label: 'DOCX (Word)', ext: '.docx', icon: <FileType2 className="h-4 w-4 text-blue-500" /> },
  { fmt: 'png', label: 'PNG Image', ext: '.png', icon: <FileImage className="h-4 w-4 text-emerald-500" /> },
  { fmt: 'jpg', label: 'JPG Image', ext: '.jpg', icon: <FileImage className="h-4 w-4 text-amber-500" /> },
];

export function CvDownloadDropdown({
  onSelectFormat,
  onSharePdf,
  loading = false,
  loadingFormat = null,
  label = 'Download',
  showLabelOnMobile = true,
  variant = 'primary',
  size = 'sm',
  direction = 'down',
  align = 'right',
  fullWidth = false,
  className = '',
}: CvDownloadDropdownProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    width: number;
  } | null>(null);
  const triggerWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isBusy = Boolean(loading || loadingFormat);
  const buttonText = loadingFormat
    ? `${loadingFormat.toUpperCase()}...`
    : label;

  const updateMenuPosition = useCallback(() => {
    if (typeof window === 'undefined' || !triggerWrapRef.current) return;
    const rect = triggerWrapRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 8;
    const desiredWidth = fullWidth ? Math.max(196, rect.width) : 200;
    const width = Math.min(desiredWidth, vw - margin * 2);

    // Compute horizontal position and clamp strictly inside viewport bounds
    const rawLeft = align === 'left' ? rect.left : rect.right - width;
    const left = Math.max(margin, Math.min(rawLeft, vw - width - margin));

    // Estimate menu height (~245px with Share PDF, ~195px without) and pick best vertical side
    const estHeight = onSharePdf ? 250 : 200;
    const spaceAbove = rect.top - margin;
    const spaceBelow = vh - rect.bottom - margin;
    const openUp =
      direction === 'up'
        ? spaceAbove >= estHeight || spaceAbove > spaceBelow
        : spaceBelow < estHeight && spaceAbove > spaceBelow;

    if (openUp) {
      setMenuPos({
        left,
        bottom: Math.max(margin, vh - rect.top + 6),
        width,
      });
    } else {
      setMenuPos({
        left,
        top: Math.max(margin, rect.bottom + 6),
        width,
      });
    }
  }, [align, direction, fullWidth, onSharePdf]);

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();

    const handleClose = () => setOpen(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, updateMenuPosition]);

  return (
    <div ref={triggerWrapRef} className={`relative ${fullWidth ? 'w-full' : 'inline-block'}`}>
      <Button
        type="button"
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        loading={isBusy}
        onClick={() => setOpen((prev) => !prev)}
        leftIcon={<Download className="h-3.5 w-3.5" />}
        rightIcon={<ChevronDown className="h-3 w-3" />}
        className={className}
        aria-label={label || 'Download CV format'}
      >
        {label && (
          <span className={showLabelOnMobile ? '' : 'hidden sm:inline'}>
            {buttonText}
          </span>
        )}
      </Button>

      {open && mounted && menuPos && createPortal(
        <>
          <div
            className="fixed inset-0 z-[75]"
            onClick={() => setOpen(false)}
          />
          <div
            style={{
              left: `${menuPos.left}px`,
              top: menuPos.top !== undefined ? `${menuPos.top}px` : undefined,
              bottom: menuPos.bottom !== undefined ? `${menuPos.bottom}px` : undefined,
              width: `${menuPos.width}px`,
            }}
            className="fixed rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-1.5 z-[80] text-xs font-medium animate-in fade-in zoom-in-95"
          >
            {FORMAT_ITEMS.map((item) => (
              <button
                key={item.fmt}
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSelectFormat(item.fmt);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-slate-800 dark:text-slate-100"
              >
                <span className="flex items-center gap-2 font-semibold whitespace-nowrap">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">{item.ext}</span>
              </button>
            ))}

            {onSharePdf && (
              <>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSharePdf();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-primary-600 dark:text-primary-400 font-semibold whitespace-nowrap"
                >
                  <span>Share PDF to Apps</span>
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                </button>
              </>
            )}
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
