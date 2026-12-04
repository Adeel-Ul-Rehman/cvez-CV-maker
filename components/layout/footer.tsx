import React from 'react';
import Link from 'next/link';
import { Container } from './container';
import { Logo } from '../ui/logo';
import { Mail } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950 py-10 transition-colors">
      <Container>
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
            <Logo size="sm" />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              108+ free CV templates &amp; AI builder · Made by{' '}
              <Link href="/about" className="font-medium text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                Adeel Ul Rehman
              </Link>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6 text-sm text-slate-600 dark:text-slate-400">
            <Link href="/templates" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors whitespace-nowrap">
              Templates
            </Link>
            <Link href="/about" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors whitespace-nowrap">
              Creator
            </Link>
            <Link href="/report-issue" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors whitespace-nowrap">
              Report an Issue
            </Link>
            <a
              href="mailto:cvezcveasy@gmail.com"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 transition-colors whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-primary-600 dark:text-primary-400" />
              <span>cvezcveasy@gmail.com</span>
            </a>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 dark:text-slate-500 gap-3">
          <p>© {new Date().getFullYear()} CVez · Built for job seekers everywhere.</p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <span>108+ Templates</span>
            <span>·</span>
            <span>ATS-Optimized</span>
            <span>·</span>
            <span>PDF · DOCX · PNG · JPG</span>
            <span>·</span>
            <span>100% Free</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
