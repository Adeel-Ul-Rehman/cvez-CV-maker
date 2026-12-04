'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppSelector } from '@/store/hooks';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { toastError, toastSuccess } from '@/components/ui/toast';
import { CheckCircle2, LifeBuoy, Mail, Send, ArrowLeft } from 'lucide-react';

const ISSUE_CATEGORIES = [
  { label: 'Bug / Error', value: 'Bug / Error' },
  { label: 'Export / Download (PDF, DOCX, Image)', value: 'Export / Download' },
  { label: 'Template / Layout', value: 'Template / Layout' },
  { label: 'AI Feature', value: 'AI Feature' },
  { label: 'Account / Login', value: 'Account / Login' },
  { label: 'Feedback / Feature Request', value: 'Feedback / Feature' },
];

export default function ReportIssuePage() {
  const { user } = useAppSelector((state) => state.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Bug / Error');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (user) {
      if (!name && user.fullName) setName(user.fullName);
      if (!email && user.email) setEmail(user.email);
    }
  }, [user, name, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3) {
      toastError('Subject too short', 'Please add a short subject for your report.');
      return;
    }
    if (description.trim().length < 10) {
      toastError('Description too short', 'Please add a few details so we can help quickly.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/api/report-issue', {
        name: name.trim(),
        email: email.trim(),
        category,
        subject: subject.trim(),
        description: description.trim(),
        pageUrl: pageUrl.trim(),
      });
      setSubmitted(true);
      toastSuccess('Report sent', 'Thanks! We received your message.');
    } catch (err: any) {
      toastError('Could not send report', err?.message || 'Please email cvezcveasy@gmail.com directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
            <LifeBuoy className="h-3.5 w-3.5" />
            Support
          </span>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white mt-0.5">
            Report an Issue
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tell us what went wrong or share feedback directly with our team.
          </p>
        </div>

        <Link
          href={user ? '/dashboard' : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-primary-600 self-start sm:self-auto"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{user ? 'Back to My CVs' : 'Back to Home'}</span>
        </Link>
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center space-y-4 shadow-xs">
          <div className="h-14 w-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Issue Report Sent
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Thank you for letting us know. Our team at{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">cvezcveasy@gmail.com</span>{' '}
              will review it shortly.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSubject('');
                setDescription('');
                setPageUrl('');
                setSubmitted(false);
              }}
            >
              Send Another Report
            </Button>
            <Link href={user ? '/dashboard' : '/templates'}>
              <Button variant="primary" size="sm">
                {user ? 'Go to My CVs' : 'Browse Templates'}
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Your Name (Optional)"
              placeholder="e.g. Alex Morgan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Reply Email (Optional)"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Select
              label="Issue Category *"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={ISSUE_CATEGORIES}
            />
            <Input
              label="Page / Feature (Optional)"
              placeholder="e.g. /dashboard or PDF export"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
            />
          </div>

          <Input
            label="Subject *"
            required
            placeholder="Brief summary of the issue"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />

          <Textarea
            label="Issue Details *"
            required
            rows={5}
            placeholder="Describe what happened and steps to reproduce it..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
            <a
              href="mailto:cvezcveasy@gmail.com"
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-primary-600 dark:text-slate-400"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>Or email cvezcveasy@gmail.com directly</span>
            </a>

            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={submitting}
              leftIcon={submitting ? undefined : <Send className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              {submitting ? 'Sending...' : 'Send Report'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

