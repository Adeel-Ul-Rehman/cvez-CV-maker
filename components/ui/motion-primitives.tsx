'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  Briefcase,
  Download,
  ShieldCheck,
  Code2,
  Cpu,
  Layers,
  Award,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function RevealOnScroll({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Refined drifting CV-themed symbols & ambient glow orbs inside pointer-events-none containers.
 */
export function FloatingBackgroundSymbols({
  variant = 'light',
}: {
  variant?: 'light' | 'dark' | 'auth';
}) {
  const prefersReduced = useReducedMotion();

  const items = [
    {
      Icon: FileText,
      top: '12%',
      left: '7%',
      dx: 10,
      dy: -16,
      rot: 6,
      duration: 7.5,
      color: variant === 'dark' ? 'text-primary-400/20' : 'text-primary-500/15',
      size: 'h-7 w-7',
      hideOnMobile: false,
    },
    {
      Icon: Sparkles,
      top: '20%',
      right: '8%',
      dx: -12,
      dy: 14,
      rot: -8,
      duration: 6.5,
      color: variant === 'dark' ? 'text-violet-400/25' : 'text-violet-500/20',
      size: 'h-6 w-6',
      hideOnMobile: false,
    },
    {
      Icon: Briefcase,
      bottom: '18%',
      left: '10%',
      dx: 14,
      dy: 12,
      rot: -5,
      duration: 8.5,
      color: variant === 'dark' ? 'text-emerald-400/20' : 'text-emerald-500/15',
      size: 'h-6 w-6',
      hideOnMobile: true,
    },
    {
      Icon: ShieldCheck,
      bottom: '22%',
      right: '11%',
      dx: -10,
      dy: -14,
      rot: 7,
      duration: 9,
      color: variant === 'dark' ? 'text-sky-400/20' : 'text-sky-500/15',
      size: 'h-7 w-7',
      hideOnMobile: true,
    },
    {
      Icon: Award,
      top: '56%',
      left: '4%',
      dx: 8,
      dy: -12,
      rot: 10,
      duration: 7.8,
      color: variant === 'dark' ? 'text-amber-400/15' : 'text-amber-500/15',
      size: 'h-5 w-5',
      hideOnMobile: true,
    },
  ];

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      {/* Gentle breathing ambient orbs */}
      {!prefersReduced && (
        <>
          <motion.div
            animate={{
              scale: [1, 1.08, 1],
              opacity: [0.35, 0.55, 0.35],
              x: [0, 18, 0],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            className={cn(
              'absolute -top-24 -left-24 h-72 w-72 rounded-full blur-[90px]',
              variant === 'dark'
                ? 'bg-primary-600/20'
                : 'bg-primary-400/15 dark:bg-primary-600/15'
            )}
          />
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
              opacity: [0.3, 0.5, 0.3],
              x: [0, -18, 0],
            }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
            className={cn(
              'absolute -bottom-24 -right-24 h-80 w-80 rounded-full blur-[100px]',
              variant === 'dark'
                ? 'bg-violet-600/20'
                : 'bg-violet-400/15 dark:bg-violet-600/15'
            )}
          />
        </>
      )}

      {/* Drifting CV domain icons */}
      {items.map((item, idx) => {
        const Icon = item.Icon;
        const posStyle: React.CSSProperties = {
          top: item.top,
          bottom: item.bottom,
          left: item.left,
          right: item.right,
        };

        return (
          <motion.div
            key={idx}
            style={posStyle}
            animate={
              prefersReduced
                ? undefined
                : {
                    y: [0, item.dy, 0],
                    x: [0, item.dx, 0],
                    rotate: [0, item.rot, 0],
                  }
            }
            transition={{
              duration: item.duration,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: idx * 0.6,
            }}
            className={cn(
              'absolute rounded-2xl p-2.5 border backdrop-blur-[1px]',
              variant === 'dark'
                ? 'bg-white/[0.03] border-white/[0.06]'
                : 'bg-white/40 dark:bg-slate-900/40 border-slate-200/40 dark:border-slate-800/40',
              item.color,
              item.hideOnMobile && 'hidden sm:flex'
            )}
          >
            <Icon className={item.size} />
          </motion.div>
        );
      })}
    </div>
  );
}

/**
 * Hero floating status chip (e.g. ATS 98% badge / Matched Jobs pill).
 */
export function FloatingChip({
  children,
  className,
  distance = 7,
  duration = 5,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  distance?: number;
  duration?: number;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      animate={prefersReduced ? undefined : { y: [0, -distance, 0] }}
      transition={{ duration, repeat: Infinity, ease: 'easeInOut', delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated AI Resume Pipeline:
 * Visually symbolizes Old CV / Notes -> CVez AI & 108+ Templates -> ATS-Ready & Job-Matched CV.
 */
export function AiPipelineShowcase() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-5 sm:p-8 shadow-[0_8px_30px_rgb(15,23,42,0.05)] overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] opacity-40 pointer-events-none"
      />

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-11 items-center gap-4 sm:gap-3">
        {/* Stage 1: Raw Input / Old CV */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
          whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="md:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <FileText className="h-4 w-4 text-slate-500" />
              Old CV / Notes
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Input
            </span>
          </div>

          {/* Animated Scanning Document Lines */}
          <div className="relative rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2 overflow-hidden">
            {!prefersReduced && (
              <motion.div
                animate={{ y: ['-10%', '115%'] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-primary-500/0 via-primary-500/15 to-primary-500/0 pointer-events-none"
              />
            )}
            <div className="h-2 w-2/3 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800" />
            <div className="h-1.5 w-5/6 rounded-full bg-slate-100 dark:bg-slate-800" />
            <div className="h-1.5 w-4/5 rounded-full bg-slate-100 dark:bg-slate-800" />
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            PDF, Word, Image, or quick wizard steps
          </p>
        </motion.div>

        {/* Animated Flow Connector 1 -> 2 */}
        <div className="md:col-span-1 flex items-center justify-center py-1 md:py-0">
          <div className="relative h-8 w-1 md:h-1 md:w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            {!prefersReduced && (
              <motion.div
                animate={{
                  x: ['-100%', '200%'],
                }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                className="hidden md:block absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-primary-500 to-violet-500"
              />
            )}
            {!prefersReduced && (
              <motion.div
                animate={{
                  y: ['-100%', '200%'],
                }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                className="md:hidden absolute inset-x-0 h-1/2 rounded-full bg-gradient-to-b from-transparent via-primary-500 to-violet-500"
              />
            )}
          </div>
        </div>

        {/* Stage 2: CVez AI Core & Templates */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, scale: 0.96 }}
          whileInView={prefersReduced ? undefined : { opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="md:col-span-3 relative rounded-2xl border border-violet-300/80 dark:border-violet-800/70 bg-gradient-to-br from-violet-600/10 via-white to-primary-600/10 dark:from-violet-950/60 dark:via-slate-900 dark:to-primary-950/50 p-4 text-center space-y-2.5 shadow-sm"
        >
          <div className="relative mx-auto h-14 w-14 flex items-center justify-center">
            {!prefersReduced && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border-2 border-dashed border-violet-400/60 dark:border-violet-500/50"
              />
            )}
            <motion.div
              animate={prefersReduced ? undefined : { scale: [1, 1.07, 1] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-600/25"
            >
              <Sparkles className="h-5 w-5" />
            </motion.div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              CVez AI &amp; 108+ Layouts
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              STAR polish · Structure · Clean formatting
            </p>
          </div>
        </motion.div>

        {/* Animated Flow Connector 2 -> 3 */}
        <div className="md:col-span-1 flex items-center justify-center py-1 md:py-0">
          <div className="relative h-8 w-1 md:h-1 md:w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            {!prefersReduced && (
              <motion.div
                animate={{
                  x: ['-100%', '200%'],
                }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear', delay: 0.9 }}
                className="hidden md:block absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-violet-500 via-emerald-500 to-transparent"
              />
            )}
            {!prefersReduced && (
              <motion.div
                animate={{
                  y: ['-100%', '200%'],
                }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'linear', delay: 0.8 }}
                className="md:hidden absolute inset-x-0 h-1/2 rounded-full bg-gradient-to-b from-violet-500 via-emerald-500 to-transparent"
              />
            )}
          </div>
        </div>

        {/* Stage 3: Ready Output + Matched Jobs */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
          whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="md:col-span-3 rounded-2xl border border-emerald-200/90 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Interview-Ready
            </span>
            <motion.span
              animate={prefersReduced ? undefined : { opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white"
            >
              ATS 98%
            </motion.span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200">
              <Download className="h-3.5 w-3.5 text-primary-600 shrink-0" />
              <span className="truncate">PDF · DOCX · PNG · JPG</span>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200">
              <Briefcase className="h-3.5 w-3.5 text-violet-600 shrink-0" />
              <span className="truncate">Matched Job Alerts</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/**
 * Creator Engineering Stack Badges with smooth staggered sinusoidal float.
 */
export function CreatorTechBadges() {
  const prefersReduced = useReducedMotion();

  const stack = [
    { label: 'Next.js & React', icon: Layers, tint: 'text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30' },
    { label: 'TypeScript', icon: Code2, tint: 'text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30' },
    { label: 'AI Co-Pilot', icon: Sparkles, tint: 'text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800/70 bg-violet-50/70 dark:bg-violet-950/30' },
    { label: 'ATS & DOCX Engine', icon: Cpu, tint: 'text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30' },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-2">
      {stack.map((item, idx) => {
        const Icon = item.icon;
        return (
          <motion.span
            key={item.label}
            animate={
              prefersReduced
                ? undefined
                : {
                    y: [0, idx % 2 === 0 ? -4 : 4, 0],
                  }
            }
            transition={{
              duration: 4 + idx * 0.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: idx * 0.35,
            }}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border shadow-xs whitespace-nowrap',
              item.tint
            )}
          >
            <Icon className="h-3 w-3 shrink-0" />
            <span>{item.label}</span>
          </motion.span>
        );
      })}
    </div>
  );
}
