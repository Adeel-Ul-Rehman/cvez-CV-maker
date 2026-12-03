'use client';

import React, { useState } from 'react';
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

  const isBusy = Boolean(loading || loadingFormat);
  const buttonText = loadingFormat
    ? `${loadingFormat.toUpperCase()}...`
    : label;

  const menuPosition = [
    direction === 'up' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
    align === 'left' ? 'left-0' : 'right-0',
  ].join(' ');

  return (
    <div className={`relative ${fullWidth ? 'w-full' : 'inline-block'}`}>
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

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div
            className={`absolute ${menuPosition} min-w-[180px] ${
              fullWidth ? 'w-full' : 'w-48'
            } rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-1 z-50 text-xs font-medium animate-in fade-in zoom-in-95`}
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
                <span className="flex items-center gap-2 font-semibold">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{item.ext}</span>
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
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-primary-600 dark:text-primary-400 font-semibold"
                >
                  <span>Share PDF to Apps</span>
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

