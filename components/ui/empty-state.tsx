'use client';

import React from 'react';
import { LucideIcon, FileText } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon?: LucideIcon | React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  children?: React.ReactNode;
}

export function EmptyState({
  icon: IconOrElement = FileText,
  title,
  description,
  actionLabel,
  onAction,
  action,
  className,
  children,
}: EmptyStateProps) {
  const isComponent = typeof IconOrElement === 'function' || (typeof IconOrElement === 'object' && IconOrElement !== null && 'render' in (IconOrElement as any));

  const finalActionLabel = action?.label || actionLabel;
  const finalOnAction = action?.onClick || onAction;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-8 sm:p-10 text-center rounded-2xl border border-dashed border-slate-300/90 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/40 my-4',
        className
      )}
    >
      <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center text-slate-500 dark:text-slate-400 mb-4">
        {isComponent ? (
          // @ts-ignore
          <IconOrElement className="h-6 w-6 stroke-[1.75]" />
        ) : (
          (IconOrElement as React.ReactNode)
        )}
      </div>
      <h4 className="text-base font-semibold text-slate-900 dark:text-white mb-1.5">{title}</h4>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-6">{description}</p>
      {finalActionLabel && finalOnAction && (
        <Button variant="primary" onClick={finalOnAction}>
          {finalActionLabel}
        </Button>
      )}
      {children}
    </div>
  );
}
