'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Sparkles,
  Globe,
  Mail,
  MessageCircle,
  GraduationCap,
  Heart,
  ShieldCheck,
  Smartphone,
  ArrowRight,
  Code2,
  Layers,
  CheckCircle2,
  MapPin,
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
  const socialLinks = [
    {
      label: 'Portfolio',
      sublabel: 'adeel-portfolio',
      href: 'https://adeel-portfolio-eight.vercel.app/',
      icon: Globe,
      highlight: true,
    },
    {
      label: 'LinkedIn',
      sublabel: 'Connect with me',
      href: 'https://linkedin.com/in/adeel-ul-rehman-73a088294',
      icon: LinkedInIcon,
      highlight: false,
    },
    {
      label: 'GitHub',
      sublabel: 'Adeel-Ul-Rehman',
      href: 'https://github.com/Adeel-Ul-Rehman',
      icon: GitHubIcon,
      highlight: false,
    },
    {
      label: 'Email',
      sublabel: 'ajadeel229@gmail.com',
      href: 'mailto:ajadeel229@gmail.com',
      icon: Mail,
      highlight: false,
    },
    {
      label: 'WhatsApp',
      sublabel: '+92 309 0005634',
      href: 'https://wa.me/923090005634',
      icon: MessageCircle,
      highlight: false,
    },
  ];

  const stats = [
    { value: '108+', label: 'Templates Included', detail: '54 Photo & 54 Clean ATS' },
    { value: '4', label: 'Export Formats', detail: 'PDF, Word, PNG & JPG' },
    { value: 'Smart AI', label: 'Instant Auto-Fill', detail: 'Notes & Job Match built-in' },
    { value: '$0', label: 'Free Forever', detail: 'Zero paywalls or watermarks' },
  ];

  const principles = [
    {
      icon: Heart,
      title: 'Zero Paywall Surprises',
      description:
        'You should never spend 30 minutes writing your CV only to get blocked at the download screen. Every template and export stays free.',
      accent: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
    },
    {
      icon: ShieldCheck,
      title: 'Simple & Private',
      description:
        'Clean flows, zero clutter, and strict respect for your personal career data. Share publicly only when you choose to.',
      accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
    },
    {
      icon: Smartphone,
      title: 'Built for Any Screen',
      description:
        'Whether you are applying from a desktop or editing quickly on your phone, every step stays smooth, fast, and readable.',
      accent: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400',
    },
  ];

  const focusAreas = [
    'Full-Stack Engineering',
    'AI & Automation',
    'Clean Product UX',
    'Open Access Tools',
  ];

  const techStack = [
    'Next.js 14',
    'React & TypeScript',
    'Tailwind CSS',
    'Multi-Model AI (Gemini + Groq)',
    'Puppeteer PDF Engine',
    'Native DOCX Builder',
  ];

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-8 px-1 sm:px-0 space-y-8 sm:space-y-12">
      {/* HEADER */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-950/60 border border-primary-200/70 dark:border-primary-800/60 text-xs font-semibold text-primary-700 dark:text-primary-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Meet the Creator</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
          Built with Purpose.{' '}
          <span className="text-primary-600 dark:text-primary-400">Free for Everyone.</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
          The story, mind, and simple philosophy behind CVez.
        </p>
      </div>

      {/* CREATOR SPOTLIGHT CARD */}
      <section className="relative rounded-3xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgb(15,23,42,0.05)] dark:shadow-none">
        {/* Soft ambient header wash */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-32 sm:h-40 bg-gradient-to-br from-primary-500/10 via-sky-400/10 to-emerald-400/10 dark:from-primary-500/15 dark:via-sky-500/10 dark:to-transparent pointer-events-none"
        />

        <div className="relative p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start">
            {/* Portrait Column */}
            <div className="flex flex-col items-center shrink-0 space-y-3">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-primary-500/25 via-sky-400/20 to-emerald-400/25 blur-xl opacity-75"
                />
                <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-lg bg-slate-100 dark:bg-slate-800">
                  <img
                    src="/me.png"
                    alt="Adeel Ul Rehman"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Open to Collaborate</span>
              </div>
            </div>

            {/* Introduction Column */}
            <div className="flex-1 text-center md:text-left space-y-5 min-w-0 w-full">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
                    Adeel Ul Rehman
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <MapPin className="h-3 w-3 text-primary-500" /> Pakistan
                  </span>
                </div>
                <p className="text-sm sm:text-base font-medium text-primary-600 dark:text-primary-400">
                  Software Engineer · Creator of CVez
                </p>
                <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  <GraduationCap className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Computer Science Undergraduate · UET Lahore</span>
                </div>
              </div>

              {/* Simple, easy-to-read 2-card summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Who I Am
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    A developer passionate about full-stack web apps, practical AI tools, and clean design that feels effortless to use.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Why I Built CVez
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    To give students and job seekers 108+ professional templates, smart AI writing help, and instant downloads without paywalls.
                  </p>
                </div>
              </div>

              {/* Focus Pills */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                {focusAreas.map((area) => (
                  <span
                    key={area}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 text-xs font-medium"
                  >
                    <CheckCircle2 className="h-3 w-3 text-primary-500 shrink-0" />
                    {area}
                  </span>
                ))}
              </div>

              {/* Easy One-Tap Connect Grid */}
              <div className="pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 text-center md:text-left">
                  Connect With Me
                </p>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                  {socialLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <a
                        key={link.label}
                        href={link.href}
                        target={link.href.startsWith('http') ? '_blank' : undefined}
                        rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                        className={
                          link.highlight
                            ? 'col-span-2 sm:col-span-1 inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2.5 rounded-xl bg-primary-600 text-white hover:bg-primary-700 shadow-sm shadow-primary-600/20 transition-all text-xs font-semibold min-h-[42px]'
                            : 'inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 hover:border-primary-300 dark:hover:border-primary-700 hover:bg-white dark:hover:bg-slate-800 transition-all text-xs font-medium min-h-[42px]'
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{link.label}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SNAPSHOT METRICS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-center sm:text-left shadow-[0_1px_3px_0_rgb(15_23_42/0.04)]"
          >
            <p className="text-2xl sm:text-3xl font-display font-extrabold text-primary-600 dark:text-primary-400">
              {item.value}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-1">
              {item.label}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {item.detail}
            </p>
          </div>
        ))}
      </section>

      {/* CORE VALUES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white">
              What Guides This Project
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Three simple promises I refuse to compromise on.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {principles.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-3 hover:shadow-md transition-all duration-200"
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${item.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* COMPACT ARCHITECTURE NOTE */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary-600 dark:text-primary-400">
            <Code2 className="h-4 w-4" />
            <span>Crafted With Modern Web Tech</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Fast rendering, responsive mobile editing, and reliable exports engineered cleanly end-to-end.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 sm:max-w-md sm:justify-end">
          {techStack.map((tech) => (
            <span
              key={tech}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>

      {/* WARM CTA BANNER */}
      <section className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-600 to-sky-600 p-6 sm:p-10 text-center text-white shadow-xl shadow-primary-600/15 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px] pointer-events-none"
        />
        <div className="relative z-10 max-w-xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-medium text-white">
            <Layers className="h-3.5 w-3.5" />
            <span>Ready in Minutes</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Build a CV You Feel Proud to Send
          </h2>
          <p className="text-xs sm:text-sm text-primary-100 leading-relaxed">
            Pick any template, polish your story with AI, and download in PDF or Word — completely free.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
            <Link href="/cv/new" className="w-full sm:w-auto">
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                className="bg-white text-primary-700 hover:bg-slate-100 font-bold shadow-md"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Create My Free CV
              </Button>
            </Link>
            <Link href="/templates" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                fullWidth
                className="border-white/40 text-white hover:bg-white/15 font-medium"
              >
                Explore 108+ Templates
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
