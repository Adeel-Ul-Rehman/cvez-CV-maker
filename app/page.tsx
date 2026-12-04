'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Container } from '@/components/layout/container';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  Download,
  Undo2,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
  Eye,
  FileCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { TemplatePreviewFrame } from '@/components/features/cv/template-preview-frame';
import {
  AiPipelineShowcase,
  FloatingBackgroundSymbols,
  FloatingChip,
  RevealOnScroll,
} from '@/components/ui/motion-primitives';

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const features = [
    {
      icon: FileText,
      title: '108+ Free Templates',
      description:
        '54 Photo & 54 No-Photo designs spanning ATS US/UK, Europass, Executive, Minimalist, Tech, and Creative layouts — zero paywalls.',
    },
    {
      icon: Sparkles,
      title: 'AI Auto-Fill & Writing',
      description:
        'Paste an old resume or LinkedIn notes to auto-fill everything, or generate tailored STAR bullet points and summaries in one tap.',
    },
    {
      icon: FileCheck,
      title: 'Job Match & 1-Page Fit',
      description:
        'Match keywords against any job description and automatically optimize spacing so your resume fits cleanly on 1 or 2 pages.',
    },
    {
      icon: Download,
      title: '4 High-Fidelity Formats',
      description:
        'Direct streaming export to pixel-perfect PDF, native editable Microsoft Word (.docx), high-res PNG, and JPG.',
    },
    {
      icon: Undo2,
      title: 'Instant Undo & Redo',
      description:
        'Step backward and forward across every content or design edit while tuning your CV.',
    },
    {
      icon: ShieldCheck,
      title: '100% Free Forever',
      description:
        'No credit cards, no hidden watermarks, no paywalls on export. Your data belongs strictly to you.',
    },
  ];

  const templates = [
    {
      key: 'adeel-signature',
      name: 'Adeel Ul Rehman Signature',
      category: 'Signature',
      description: 'Official single-column format with deep navy headings and high-density technical sections.',
      thumbnail: '/template-thumbnails/adeel-signature.png',
    },
    {
      key: 'executive-modern-photo',
      name: 'Executive Modern Photo',
      category: 'Modern',
      description: 'Two-column format with candidate photo, cobalt blue accents, and clean typography.',
      thumbnail: '/template-thumbnails/executive-modern-photo.png',
    },
    {
      key: 'creative-profile',
      name: 'Creative Profile Two-Column',
      category: 'Creative',
      description: 'Vibrant two-column layout with emerald green accents, photo sidebar, and diamond bullets.',
      thumbnail: '/template-thumbnails/creative-profile.png',
    },
    {
      key: 'teal-minimalist',
      name: 'Teal Minimalist Professional',
      category: 'Modern',
      description: 'Clean UK/EU layout with petrol blue accents and timeline work history.',
      thumbnail: '/template-thumbnails/teal-minimalist.png',
    },
    {
      key: 'navy-executive-sidebar',
      name: 'Navy Executive Sidebar',
      category: 'Executive',
      description: 'Solid deep navy sidebar with crisp white typography and executive career focus.',
      thumbnail: '/template-thumbnails/navy-executive-sidebar.png',
    },
    {
      key: 'europass',
      name: 'Europass Standard',
      category: 'EU Standard',
      description: 'Clean single-column European format with top-right photo and clear timeline hierarchy.',
      thumbnail: '/template-thumbnails/europass.png',
    },
    {
      key: 'jobhire-chronological',
      name: 'Jobhire Chronological',
      category: 'ATS-Friendly',
      description: 'Clean corporate layout prioritizing work experience and measurable career progression.',
      thumbnail: '/template-thumbnails/jobhire-chronological.png',
    },
    {
      key: 'jobhire-creative',
      name: 'Jobhire Creative',
      category: 'Creative Design',
      description: 'Modern two-column asymmetric layout with a 32% styled sidebar for skills and contact data.',
      thumbnail: '/template-thumbnails/jobhire-creative.png',
    },
  ];

  const steps = [
    {
      step: '01',
      title: 'Pick From 108+ Templates',
      description: 'Browse clean ATS layouts or stylish sidebar templates with Photo & No-Photo options.',
    },
    {
      step: '02',
      title: 'Paste, Type, or Enhance with AI',
      description: 'Paste an old CV for instant AI Auto-Fill, or breeze through the clean mobile-ready wizard.',
    },
    {
      step: '03',
      title: 'Export & Land the Job',
      description: 'Check your Job Match ATS score, auto-fit to 1 page, and download PDF, DOCX, PNG, or JPG.',
    },
  ];

  const faqs = [
    {
      q: 'Is CV Maker really 100% free?',
      a: 'Yes, completely free. You get full access to all 108+ templates, AI Auto-Fill & writing tools, Job Match ATS checks, and watermark-free PDF, DOCX, PNG, and JPG exports.',
    },
    {
      q: 'Are the exported files ATS-friendly?',
      a: 'Absolutely. Our templates follow semantic document hierarchy, standard headings, and clean typographic grids designed to pass corporate Applicant Tracking Systems with ease.',
    },
    {
      q: 'Can I edit the exported Word (.docx) document?',
      a: 'Yes! Our export engine builds genuine native Word tables, paragraphs, and styles—not a locked or rasterized image—allowing you to freely edit text in Microsoft Word, Google Docs, or LibreOffice.',
    },
    {
      q: 'How does the AI writing assistant work?',
      a: 'Our backend uses an intelligent cascading fallback chain (Gemini → Groq → HuggingFace) to generate STAR-method bullet points, tailor your summary, and audit ATS compatibility in real time.',
    },
    {
      q: 'Can I share my CV with recruiters online?',
      a: 'Yes! Every CV includes optional one-click public sharing that generates a secure, clean URL-safe link you can add to your job applications or email signature.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 selection:bg-primary-600 selection:text-white">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative pt-12 pb-16 sm:pt-16 sm:pb-24 md:pt-20 md:pb-28 overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-60 pointer-events-none" />
          <FloatingBackgroundSymbols variant="light" />
          <div
            aria-hidden="true"
            className="absolute -top-28 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-primary-500/10 blur-[120px] pointer-events-none"
          />

          <Container className="relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <RevealOnScroll className="lg:col-span-7 text-center lg:text-left space-y-5 sm:space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-600 animate-pulse" />
                  <span>108+ Free Templates · AI Writing · Matched Job Alerts</span>
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-display font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.1] max-w-2xl mx-auto lg:mx-0">
                  Build a standout CV in minutes —{' '}
                  <span className="text-primary-600 dark:text-primary-400 sm:whitespace-nowrap">free forever.</span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  Choose from 108+ ATS-ready and executive designs, auto-fill from notes with AI, discover CV-matched jobs, and export crisp PDF or Word files without paywalls.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                  <Link href="/register" className="w-full sm:w-auto">
                    <Button variant="primary" size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Get Started Free
                    </Button>
                  </Link>
                  <Link href="/templates" className="w-full sm:w-auto">
                    <Button variant="outline" size="lg" fullWidth leftIcon={<Eye className="h-4 w-4" />} className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                      Browse 108+ Templates
                    </Button>
                  </Link>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> No credit card needed
                  </span>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> Native PDF &amp; Word export
                  </span>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> Zero watermarks
                  </span>
                </div>
              </RevealOnScroll>

              {/* Hero Visual Mockup */}
              <RevealOnScroll delay={0.12} className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-sm sm:max-w-md aspect-[1/1.38] rounded-2xl p-2 bg-white dark:bg-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.12)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] border border-slate-200/90 dark:border-slate-800">
                  <FloatingChip
                    distance={6}
                    duration={5.2}
                    className="absolute -top-3 left-3 sm:-top-3.5 sm:-left-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl px-3 py-1.5 shadow-lg shadow-violet-600/25 flex items-center gap-1.5 z-10 text-[11px] font-semibold whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>AI Resume Studio</span>
                  </FloatingChip>
                  <div className="w-full h-full rounded-xl overflow-hidden bg-white relative border border-slate-100 dark:border-slate-800">
                    <TemplatePreviewFrame templateKey="europass" />
                  </div>
                  <FloatingChip
                    distance={7}
                    duration={4.6}
                    delay={0.6}
                    className="absolute bottom-3 right-3 sm:-bottom-4 sm:-right-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl px-3.5 py-2.5 shadow-xl border border-slate-200/90 dark:border-slate-800 flex items-center gap-3 z-10"
                  >
                    <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                      98%
                    </div>
                    <div className="text-left text-xs whitespace-nowrap">
                      <p className="font-semibold text-slate-900 dark:text-white">ATS Fit Score</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Verified layout hierarchy</p>
                    </div>
                  </FloatingChip>
                </div>
              </RevealOnScroll>
            </div>
          </Container>
        </section>

        {/* TRUST STRIP */}
        <section className="py-5 border-y border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950/60">
          <Container>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 text-center">
              <span>108+ Photo &amp; ATS Templates</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span>AI Auto-Fill &amp; Star Bullets</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span>CV-Matched Job Alerts</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span>PDF, DOCX, PNG, JPG</span>
            </div>
          </Container>
        </section>

        {/* ANIMATED AI RESUME PIPELINE */}
        <section className="py-12 sm:py-16 bg-slate-50/70 dark:bg-[#090d16]">
          <Container>
            <div className="max-w-6xl mx-auto space-y-6">
              <RevealOnScroll className="text-center space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-600 dark:text-violet-400">
                  Live Workflow Engine
                </p>
                <h2 className="text-xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                  From Rough Notes to Job-Ready CV
                </h2>
              </RevealOnScroll>
              <AiPipelineShowcase />
            </div>
          </Container>
        </section>

        {/* FEATURES GRID */}
        <section className="py-16 sm:py-24 bg-slate-50 dark:bg-[#090d16]">
          <Container>
            <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
                Everything Included
              </p>
              <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-tight">
                Engineered for Speed, Clarity, and Interviews
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Clean typography that passes Applicant Tracking Systems and reads effortlessly to hiring managers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {features.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <RevealOnScroll key={idx} delay={idx * 0.05}>
                    <div className="h-full p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/85 dark:border-slate-800/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-md hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-4">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">{feat.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{feat.description}</p>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </Container>
        </section>

        {/* TEMPLATE PREVIEW STRIP */}
        <section className="py-20 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40">
          <Container>
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-10 sm:mb-12 text-center md:text-left">
              <div>
                <Badge variant="primary" className="mb-2">108+ Document Styles</Badge>
                <h2 className="text-2xl sm:text-3xl font-display font-bold">Featured Templates Preview</h2>
              </div>
              <Link href="/templates">
                <Button variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Explore All 108+
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6">
              {templates.map((tpl) => (
                <div
                  key={tpl.key}
                  className="group rounded-xl sm:rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-lg transition-all duration-200 flex flex-col"
                >
                  <div className="relative aspect-[1/1.38] bg-white overflow-hidden flex items-center justify-center border-b border-slate-100 dark:border-slate-800">
                    <Link href={`/templates/${tpl.key}/preview`} className="block w-full h-full">
                      <TemplatePreviewFrame templateKey={tpl.key} />
                    </Link>
                    <div className="hidden sm:flex absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center gap-2 backdrop-blur-[2px] z-10">
                      <Link href={`/templates/${tpl.key}/preview`}>
                        <Button variant="secondary" size="sm" leftIcon={<Eye className="h-4 w-4" />}>
                          Preview
                        </Button>
                      </Link>
                      <Link href={`/register?template=${tpl.key}`}>
                        <Button variant="primary" size="sm">
                          Use
                        </Button>
                      </Link>
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <h4 className="font-semibold text-xs sm:text-base truncate">{tpl.name}</h4>
                        <Badge variant="outline" className="text-[9px] sm:text-xs px-1 py-0 shrink-0 hidden sm:inline-flex">{tpl.category}</Badge>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-2 hidden sm:block">{tpl.description}</p>
                    </div>
                    <div className="sm:hidden pt-1.5 border-t border-slate-100 dark:border-slate-800 mt-2 flex items-center justify-between">
                      <Link href={`/templates/${tpl.key}/preview`} className="text-[11px] font-medium text-slate-500 py-1.5 pr-2">
                        Preview
                      </Link>
                      <Link href={`/register?template=${tpl.key}`} className="text-[11px] font-semibold text-primary-600 py-1.5 pl-2">
                        Use →
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-16 sm:py-24 bg-slate-50 dark:bg-[#090d16]">
          <Container>
            <div className="text-center max-w-xl mx-auto mb-12 sm:mb-16 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
                Simple Workflow
              </p>
              <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-tight">How It Works in 3 Steps</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {steps.map((st, i) => (
                <div
                  key={i}
                  className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/85 dark:border-slate-800/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3"
                >
                  <span className="inline-flex items-center justify-center h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-primary-600 dark:text-primary-400">
                    {st.step}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{st.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{st.description}</p>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* FAQ ACCORDION */}
        <section className="py-16 sm:py-24 border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950/40">
          <Container>
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-10 sm:mb-12 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
                  Common Questions
                </p>
                <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-tight">Frequently Asked Questions</h2>
              </div>

              <div className="space-y-3">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200/85 dark:border-slate-800/90 bg-white dark:bg-slate-900/90 overflow-hidden transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 text-sm sm:text-base font-semibold text-slate-900 dark:text-white hover:text-primary-600 transition-colors cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={cn('h-4 w-4 text-slate-400 transition-transform duration-200 shrink-0', isOpen && 'rotate-180 text-primary-600')}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/60 pt-3 leading-relaxed">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </Container>
        </section>

        {/* FINAL CTA BANNER */}
        <section className="py-16 sm:py-24 bg-slate-950 text-white relative overflow-hidden border-t border-slate-900">
          <FloatingBackgroundSymbols variant="dark" />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-25 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:20px_20px]"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-24 left-1/2 -translate-x-1/2 h-64 w-[520px] rounded-full bg-primary-600/20 blur-[110px] pointer-events-none"
          />
          <Container>
            <div className="max-w-2xl mx-auto text-center space-y-5 relative z-10">
              <h2 className="text-2xl sm:text-4xl font-display font-bold text-white tracking-tight">
                Ready to build your next opportunity?
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Start in seconds with 108+ free layouts, AI bullet polish, and automatic CV-matched job alerts.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                <Link href="/register">
                  <Button variant="primary" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Build My Free CV Now
                  </Button>
                </Link>
                <Link href="/templates">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-slate-700 text-slate-200 hover:bg-slate-900 hover:text-white"
                  >
                    Explore Templates
                  </Button>
                </Link>
              </div>
            </div>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  );
}
