'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { List, AlignLeft, Plus, ArrowUp, ArrowDown, X, Wand2 } from 'lucide-react';
import { linesFromDescription, cleanFormattingText } from '@/lib/cv/section-presets';

interface DescriptionInputProps {
  label?: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholderBullets?: string;
  placeholderParagraph?: string;
  actionSlot?: React.ReactNode;
  defaultMode?: 'bullets' | 'paragraph';
  forcedMode?: 'bullets' | 'paragraph';
  hideModeToggle?: boolean;
  maxLength?: number;
}

/**
 * Dual-mode description editor: lets users seamlessly write either interactive
 * per-line Bullet Points (press Enter for next bullet — no manual "•" typing on mobile)
 * OR a flowing Paragraph, controlled either locally or by a parent section Format bar.
 */
export function DescriptionInput({
  label,
  value,
  onChange,
  placeholderBullets = 'Type an achievement or task and press Enter...',
  placeholderParagraph = 'Write a concise summary paragraph...',
  actionSlot,
  defaultMode,
  forcedMode,
  hideModeToggle = false,
  maxLength = 2000,
}: DescriptionInputProps) {
  const inferInitialMode = (): 'bullets' | 'paragraph' => {
    if (forcedMode) return forcedMode;
    if (defaultMode) return defaultMode;
    const trimmed = (value || '').trim();
    if (!trimmed) return 'bullets';
    if (trimmed.includes('\n') || /^[•\-*▪▸]/.test(trimmed)) return 'bullets';
    return 'paragraph';
  };

  const [mode, setMode] = useState<'bullets' | 'paragraph'>(inferInitialMode);
  const [rows, setRows] = useState<string[]>(() => {
    const initial = linesFromDescription(value);
    return initial.length > 0 ? initial : [''];
  });
  const lastEmittedRef = useRef<string>(value || '');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Follow parent section Format bar when forcedMode changes
  useEffect(() => {
    if (!forcedMode) return;
    setMode(forcedMode);
    if (forcedMode === 'bullets') {
      const parsed = linesFromDescription(value);
      setRows(parsed.length > 0 ? parsed : ['']);
    }
  }, [forcedMode, value]);

  // Re-sync local rows only when value changes externally (e.g. AI generation / template switch)
  useEffect(() => {
    const normalizedVal = value || '';
    if (normalizedVal !== lastEmittedRef.current) {
      lastEmittedRef.current = normalizedVal;
      const parsed = linesFromDescription(normalizedVal);
      setRows(parsed.length > 0 ? parsed : ['']);
      if (!forcedMode && normalizedVal.includes('\n') && /^[•\-*▪▸]/.test(normalizedVal.trim())) {
        setMode('bullets');
      }
    }
  }, [value, forcedMode]);

  const emitRows = (nextRows: string[]) => {
    const safeRows = nextRows.length > 0 ? nextRows : [''];
    setRows(safeRows);
    const nonEmpty = safeRows
      .map((r) => r.replace(/^[•\-*▪▸]\s*/, '').trim())
      .filter(Boolean);
    const serialized =
      nonEmpty.length > 0 ? nonEmpty.map((r) => `• ${r}`).join('\n').slice(0, maxLength) : '';
    lastEmittedRef.current = serialized;
    onChange(serialized);
  };

  const handleModeSwitch = (target: 'bullets' | 'paragraph') => {
    if (target === mode) return;
    if (target === 'paragraph') {
      const joined = linesFromDescription(value).join(' ').slice(0, maxLength);
      lastEmittedRef.current = joined;
      onChange(joined);
    } else {
      const existing = (value || '').trim();
      if (existing) {
        const splitSentences = existing.includes('\n')
          ? linesFromDescription(existing)
          : existing
              .split(/(?<=[.!?])\s+/)
              .map((s) => s.trim())
              .filter(Boolean);
        emitRows(splitSentences);
      } else {
        setRows(['']);
      }
    }
    setMode(target);
  };

  const handleCleanFormat = () => {
    if (!(value || '').trim()) return;
    if (mode === 'bullets') {
      emitRows(
        rows.map((b) => {
          const t = b.replace(/^[•\-*▪▸]+\s*/, '').replace(/\s+/g, ' ').trim();
          return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
        })
      );
    } else {
      const cleaned = cleanFormattingText(value || '').replace(/^•\s*/gm, '').slice(0, maxLength);
      lastEmittedRef.current = cleaned;
      onChange(cleaned);
    }
  };

  const focusRow = (idx: number) => {
    requestAnimationFrame(() => {
      inputRefs.current[idx]?.focus();
    });
  };

  return (
    <div className="space-y-2">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          {label && (
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              {label}
            </label>
          )}
          {!hideModeToggle && (
            <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800/90 p-0.5 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => handleModeSwitch('bullets')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                  mode === 'bullets'
                    ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <List className="h-3 w-3" />
                Bullets
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('paragraph')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                  mode === 'paragraph'
                    ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <AlignLeft className="h-3 w-3" />
                Paragraph
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap ml-auto">
          {(value || '').trim().length > 0 && (
            <button
              type="button"
              onClick={handleCleanFormat}
              title="Fix spacing and capitalization"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Wand2 className="h-3 w-3" />
              Clean
            </button>
          )}
          {actionSlot}
        </div>
      </div>

      {/* Mode 1: Interactive Bullets Builder */}
      {mode === 'bullets' ? (
        <div className="space-y-1.5">
          {rows.map((line, bIdx) => (
            <div key={bIdx} className="flex items-start gap-1.5 group">
              <span className="mt-3 h-1.5 w-1.5 rounded-full bg-primary-500 shrink-0" />
              <input
                ref={(el) => {
                  inputRefs.current[bIdx] = el;
                }}
                type="text"
                value={line}
                placeholder={placeholderBullets}
                onChange={(e) => {
                  const next = [...rows];
                  next[bIdx] = e.target.value;
                  emitRows(next);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const next = [...rows];
                    next.splice(bIdx + 1, 0, '');
                    setRows(next);
                    focusRow(bIdx + 1);
                  } else if (e.key === 'Backspace' && !line && rows.length > 1) {
                    e.preventDefault();
                    const next = rows.filter((_, i) => i !== bIdx);
                    emitRows(next);
                    focusRow(Math.max(0, bIdx - 1));
                  }
                }}
                className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
              />
              <div className="flex items-center gap-0.5 pt-1 shrink-0">
                {rows.length > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={bIdx === 0}
                      onClick={() => {
                        const next = [...rows];
                        [next[bIdx - 1], next[bIdx]] = [next[bIdx], next[bIdx - 1]];
                        emitRows(next);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      title="Move bullet up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={bIdx === rows.length - 1}
                      onClick={() => {
                        const next = [...rows];
                        [next[bIdx + 1], next[bIdx]] = [next[bIdx], next[bIdx + 1]];
                        emitRows(next);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      title="Move bullet down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </>
                )}
                {(rows.length > 1 || line.trim().length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = rows.filter((_, i) => i !== bIdx);
                      emitRows(next);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-500"
                    title="Remove bullet"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => {
                const next = [...rows, ''];
                setRows(next);
                focusRow(next.length - 1);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 px-1.5 py-1 rounded-md hover:bg-primary-50 dark:hover:bg-primary-950/30 transition-colors"
            >
              <Plus className="h-3 w-3" />
              Add bullet point
            </button>
            <span className="text-[10px] text-slate-400 hidden sm:inline">
              Press Enter for next bullet
            </span>
          </div>
        </div>
      ) : (
        /* Mode 2: Flowing Narrative Paragraph */
        <Textarea
          placeholder={placeholderParagraph}
          rows={3}
          value={(value || '').replace(/^•\s*/gm, '')}
          onChange={(e) => {
            const v = e.target.value.slice(0, maxLength);
            lastEmittedRef.current = v;
            onChange(v);
          }}
        />
      )}
    </div>
  );
}
