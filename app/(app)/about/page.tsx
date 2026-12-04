'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  CreatorTechBadges,
  FloatingBackgroundSymbols,
  RevealOnScroll,
} from '@/components/ui/motion-primitives';
import {
  Globe,
  Mail,
  MessageCircle,
  GraduationCap,
  MapPin,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react';

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5c.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34c-.46-1.16-1.11-1.47-1.11-1.47c-.91-.62.07-.6.07-.6c1 .07 1.53 1.03 1.53 1.03c.87 1.52 2.34 1.07 2.91.83c.09-.65.35-1.09.63-1.34c-2.22-.25-4.55-1.11-4.55-4.92c0-1.11.38-2 1.03-2.71c-.1-.25-.45-1.29.1-2.64c0 0 .84-.27 2.75 1.02c.79-.22 1.65-.33 2.5-.33c.85 0 1.71.11 2.5.33c1.91-1.29 2.75-1.02 2.75-1.02c.55 1.35.2 2.39.1 2.64c.65.71 1.03 1.6 1.03 2.71c0 3.82-2.34 4.66-4.57 4.91c.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

export default function AboutCreatorPage() {
  const channels = [
    {
      label: 'Portfolio',
      value: 'adeel-portfolio-eight.vercel.app',
      href: 'https://adeel-portfolio-eight.vercel.app/',
      icon: Globe,
    },
    {
      label: 'LinkedIn',
      value: 'in/adeel-ul-rehman',
      href: 'https://linkedin.com/in/adeel-ul-rehman-73a088294',
      icon: LinkedInIcon,
    },
    {
      label: 'GitHub',
      value: 'github.com/Adeel-Ul-Rehman',
      href: 'https://github.com/Adeel-Ul-Rehman',
      icon: GitHubIcon,
    },
    {
      label: 'Email',
      value: 'ajadeel229@gmail.com',
      href: 'mailto:ajadeel229@gmail.com',
      icon: Mail,
    },
    {
      label: 'WhatsApp',
      value: '+92 309 0005634',
      href: 'https://wa.me/923090005634',
      icon: MessageCircle,
    },
  ];

  const metrics = [
    { value: '108+', label: 'Resume Templates', detail: '54 photo & 54 clean ATS layouts' },
    { value: '4 Formats', label: 'Native Exports', detail: 'PDF, Word (.docx), PNG & JPG' },
    { value: 'Smart AI', label: 'Co-Pilot & Jobs', detail: 'Auto-fill, ATS match & alerts' },
    { value: '$0', label: 'Always Free', detail: 'Zero paywalls or watermarks' },
  ];

  const pillars = [
    {
      index: '01',
      title: 'No Paywall Traps',
      body: 'Most resume sites let you type for half an hour and block you at download. Every layout, AI helper, and export here stays free.',
    },
    {
      index: '02',
      title: 'Privacy Without Clutter',
      body: 'Your career history stays yours. Clean forms, zero intrusive ads, and full control over whether anything is shared publicly.',
    },
    {
      index: '03',
      title: 'Built for Any Screen',
      body: 'Whether writing carefully on a laptop or updating your CV on a phone between interviews, the entire workflow stays clear and responsive.',
    },
  ];

  return (
    <div className="relative max-w-4xl mx-auto py-4 sm:py-10 px-1 sm:px-0 space-y-10 sm:space-y-14 overflow-hidden">
      <FloatingBackgroundSymbols variant="light" />

      {/* EDITORIAL PAGE HEADER */}
      <RevealOnScroll>
        <header className="relative z-10 space-y-3 border-b border-slate-200/80 dark:border-slate-800/80 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-400">
            Creator &amp; Philosophy
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
            Designed cleanly. Free for everyone.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            CVez is independently engineered so students, graduates, and working professionals can build recruiter-ready CVs without barriers.
          </p>
        </header>
      </RevealOnScroll>

      {/* EXECUTIVE CREATOR PROFILE CARD */}
      <RevealOnScroll delay={0.08}>
        <section className="relative z-10 rounded-2xl border border-slate-200/85 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_10px_30px_rgba(15,23,42,0.03)] p-5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-7 sm:gap-10 items-start">
            {/* Portrait & Identity */}
            <div className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-left space-y-4">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-3xl bg-gradient-to-br from-primary-500/20 via-violet-500/15 to-emerald-500/20 blur-md animate-pulse pointer-events-none"
                />
                <div className="relative w-36 h-40 sm:w-44 sm:h-48 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 shadow-sm">
                  <img
                    src="/me.png"
                    alt="Adeel Ul Rehman"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                  Adeel Ul Rehman
                </h2>
                <p className="text-xs sm:text-sm font-medium text-primary-600 dark:text-primary-400">
                  Software Engineer · Creator of CVez
                </p>
                <div className="pt-1 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <p className="flex items-center justify-center md:justify-start gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>CS Undergraduate, UET Lahore</span>
                  </p>
                  <p className="flex items-center justify-center md:justify-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Lahore, Pakistan</span>
                  </p>
                </div>
                <CreatorTechBadges />
              </div>
            </div>

          {/* Simple Narrative + Clean Contact Links */}
          <div className="md:col-span-8 space-y-6">
            <div className="space-y-3 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                <strong className="font-semibold text-slate-900 dark:text-white">Who I am:</strong>{' '}
                I am a Computer Science student at UET Lahore focused on full-stack web engineering, practical AI tooling, and clean product interfaces.
              </p>
              <p>
                <strong className="font-semibold text-slate-900 dark:text-white">Why I built CVez:</strong>{' '}
                Good people get slowed down by messy formatting tools or paywalled export buttons. I built CVez to give everyone fast templates, thoughtful AI assistance, job matching, and reliable exports in one simple place.
              </p>
            </div>

            {/* Clean Contact Directory */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Connect Directly
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {channels.map((ch) => {
                  const Icon = ch.icon;
                  const external = ch.href.startsWith('http');
                  return (
                    <a
                      key={ch.label}
                      href={ch.href}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noopener noreferrer' : undefined}
                      className="group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white leading-none">
                            {ch.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                            {ch.value}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
      </RevealOnScroll>

      {/* CLEAN SPEC ROW */}
      <RevealOnScroll delay={0.12}>
        <section className="relative z-10 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 dark:divide-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/75">
          {metrics.map((m) => (
            <div key={m.label} className="p-5 sm:p-6">
              <p className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                {m.value}
              </p>
              <p className="text-xs font-semibold text-primary-600 dark:text-primary-400 mt-1">
                {m.label}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{m.detail}</p>
            </div>
          ))}
        </section>
      </RevealOnScroll>

      {/* CORE PILLARS */}
      <section className="relative z-10 space-y-5">
        <RevealOnScroll>
          <div>
            <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white">
              Product Principles
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              How CVez is designed and maintained.
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {pillars.map((pillar, idx) => (
            <RevealOnScroll key={pillar.index} delay={idx * 0.06}>
              <div className="h-full p-5 sm:p-6 rounded-2xl border border-slate-200/85 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/90 space-y-2.5 hover:-translate-y-0.5 hover:shadow-md transition-all">
                <span className="text-xs font-mono font-semibold text-primary-600 dark:text-primary-400">
                  {pillar.index}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {pillar.body}
                </p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      {/* ARCHITECTURAL DARK CTA */}
      <RevealOnScroll delay={0.1}>
        <section className="relative z-10 overflow-hidden rounded-2xl bg-slate-950 dark:bg-slate-900 border border-slate-800 px-6 py-8 sm:px-10 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-white">
          <FloatingBackgroundSymbols variant="dark" />
          <div className="relative z-10 space-y-1.5 max-w-lg">
          <h2 className="text-xl sm:text-2xl font-display font-bold text-white">
            Ready to build your next CV?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Pick from 108+ structured templates, fill cleanly on mobile or desktop, and download anytime.
          </p>
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <Link href="/cv/new">
            <Button
              variant="primary"
              size="md"
              fullWidth
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Create New CV
            </Button>
          </Link>
          <Link href="/templates">
            <Button
              variant="outline"
              size="md"
              fullWidth
              className="border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              Browse Templates
            </Button>
          </Link>
        </div>
      </section>
      </RevealOnScroll>
    </div>
  );
}
