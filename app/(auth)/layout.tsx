import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-slate-50 dark:bg-[#090d16] transition-colors p-4 sm:p-6 md:p-8 overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-70 pointer-events-none" />
      <div
        aria-hidden="true"
        className="absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-[640px] rounded-full bg-primary-500/10 blur-[110px] pointer-events-none"
      />

      <div className="relative z-10 flex items-center justify-between w-full max-w-5xl mx-auto">
        <Logo size="md" />
        <ThemeToggle />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center my-6 sm:my-10">
        <div className="w-full max-w-[420px]">{children}</div>
      </div>

      <div className="relative z-10 text-center text-xs text-slate-500 dark:text-slate-400 py-3">
        <p>© {new Date().getFullYear()} CVez · 108+ Free Templates · No credit card required</p>
      </div>
    </div>
  );
}
