'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { CvConfig } from '@/lib/cv/schema';
import { LiveCvCanvas } from '@/components/features/cv/live-cv-canvas';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import {
  AlignLeft,
  Camera,
  Check,
  LayoutGrid,
  Palette,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export const CV_FONT_OPTIONS = [
  { label: 'Inter (Modern Minimalist)', short: 'Inter', value: 'Inter' },
  { label: 'DM Sans (Product & Editorial)', short: 'DM Sans', value: 'DM Sans' },
  { label: 'Space Grotesk (Startup & Tech)', short: 'Space Grotesk', value: 'Space Grotesk' },
  { label: 'Roboto (Clean Modern)', short: 'Roboto', value: 'Roboto' },
  { label: 'Open Sans (Clear & Neutral)', short: 'Open Sans', value: 'Open Sans' },
  { label: 'Lato (Warm & Corporate)', short: 'Lato', value: 'Lato' },
  { label: 'Montserrat (Contemporary Bold)', short: 'Montserrat', value: 'Montserrat' },
  { label: 'Poppins (Geometric Modern)', short: 'Poppins', value: 'Poppins' },
  { label: 'Playfair Display (Luxury Serif)', short: 'Playfair', value: 'Playfair Display' },
  { label: 'Source Serif 4 (Academic & Legal)', short: 'Source Serif', value: 'Source Serif 4' },
  { label: 'Georgia (Refined Serif)', short: 'Georgia', value: 'Georgia' },
  { label: 'Merriweather (Executive Editorial)', short: 'Merriweather', value: 'Merriweather' },
  { label: 'Garamond (Traditional Elegant)', short: 'Garamond', value: 'Garamond' },
  { label: 'Times New Roman (Academic Classic)', short: 'Times New Roman', value: 'Times New Roman' },
  { label: 'Arial (Universal Standard)', short: 'Arial', value: 'Arial' },
  { label: 'Calibri (Corporate Standard)', short: 'Calibri', value: 'Calibri' },
  { label: 'Trebuchet MS (Dynamic Sans)', short: 'Trebuchet MS', value: 'Trebuchet MS' },
  { label: 'Verdana (Legible Screen)', short: 'Verdana', value: 'Verdana' },
] as const;

export const CV_COLOR_SWATCHES = [
  { label: 'Navy', hex: '#0B3D91' },
  { label: 'Royal Blue', hex: '#2563EB' },
  { label: 'Slate', hex: '#334155' },
  { label: 'Emerald', hex: '#059669' },
  { label: 'Violet', hex: '#7C3AED' },
  { label: 'Teal', hex: '#0D9488' },
  { label: 'Crimson', hex: '#BE123C' },
  { label: 'Amber', hex: '#B45309' },
  { label: 'Graphite', hex: '#111827' },
  { label: 'Indigo', hex: '#4F46E5' },
] as const;

type ToolKey = 'colors' | 'font' | 'align' | 'spacing' | 'photo' | 'template';

interface MobileDesignStudioProps {
  config: CvConfig;
  templateKey: string;
  templateName: string;
  supportsPhoto: boolean;
  data: any;
  onChangeConfig: (field: keyof CvConfig, val: any, instantHistory?: boolean) => void;
  onOpenTemplateSwitcher: () => void;
  onFitToOnePage: () => void;
  undoCount: number;
  redoCount: number;
  onUndo: () => void;
  onRedo: () => void;
}

export function MobileDesignStudio({
  config,
  templateKey,
  templateName,
  supportsPhoto,
  data,
  onChangeConfig,
  onOpenTemplateSwitcher,
  onFitToOnePage,
  undoCount,
  redoCount,
  onUndo,
  onRedo,
}: MobileDesignStudioProps) {
  const [activeTool, setActiveTool] = useState<ToolKey | null>('colors');
  const [scale, setScale] = useState(0.45);
  const [customZoom, setCustomZoom] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  // Auto-fit preview to phone width whenever stage size changes and user isn't manually zoomed
  useEffect(() => {
    const el = stageRef.current;
    if (!el || customZoom) return;
    const recalc = () => {
      const w = el.clientWidth - 20;
      if (w > 0) {
        const fit = Math.min(0.95, Math.max(0.32, Number((w / 794).toFixed(3))));
        setScale(fit);
      }
    };
    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [customZoom, activeTool]);

  const toggleTool = (tool: ToolKey) => {
    setActiveTool((prev) => (prev === tool ? null : tool));
  };

  const tools: { key: ToolKey; label: string; icon: React.ReactNode }[] = [
    {
      key: 'colors',
      label: 'Colors',
      icon: (
        <span
          className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-600 shadow-xs"
          style={{ backgroundColor: config.primaryColor }}
        />
      ),
    },
    { key: 'font', label: 'Font', icon: <Type className="h-4 w-4" /> },
    { key: 'align', label: 'Align', icon: <AlignLeft className="h-4 w-4" /> },
    { key: 'spacing', label: 'Spacing', icon: <SlidersHorizontal className="h-4 w-4" /> },
    ...(supportsPhoto ? [{ key: 'photo' as ToolKey, label: 'Photo', icon: <Camera className="h-4 w-4" /> }] : []),
    { key: 'template', label: 'Template', icon: <LayoutGrid className="h-4 w-4" /> },
  ];

  return (
    <div className="lg:hidden flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-200/80 dark:bg-slate-950">
      {/* Studio Mini Toolbar: Zoom, Fit, Undo/Redo, Fit 1 Page */}
      <div className="h-11 px-2.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setCustomZoom(true);
              setScale((p) => Math.max(0.3, Number((p - 0.08).toFixed(2))));
            }}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCustomZoom(false)}
            className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            title="Fit screen width"
          >
            {customZoom ? `${Math.round(scale * 100)}%` : 'Fit'}
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomZoom(true);
              setScale((p) => Math.min(1.4, Number((p + 0.08).toFixed(2))));
            }}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick Undo & Redo directly accessible while tweaking design */}
          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={onUndo}
              disabled={undoCount === 0}
              aria-label="Undo"
              className="px-2 py-1.5 text-slate-700 dark:text-slate-200 disabled:opacity-30 active:bg-slate-100 dark:active:bg-slate-700"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={redoCount === 0}
              aria-label="Redo"
              className="px-2 py-1.5 text-slate-700 dark:text-slate-200 disabled:opacity-30 border-l border-slate-200 dark:border-slate-700 active:bg-slate-100 dark:active:bg-slate-700"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onFitToOnePage}
            className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1"
          >
            <Sparkles className="h-3 w-3" />
            <span>Fit 1-Pg</span>
          </button>
        </div>
      </div>

      {/* Live Preview Canvas Viewport */}
      <div
        ref={stageRef}
        className="flex-1 min-h-0 overflow-auto p-2.5 flex justify-center items-start scroll-smooth"
      >
        <div className="shadow-xl rounded-sm overflow-hidden bg-white shrink-0 border border-slate-200/80 dark:border-slate-800">
          <LiveCvCanvas
            templateKey={templateKey}
            data={data}
            config={config}
            scale={scale}
            showPageBreakGuide={true}
          />
        </div>
      </div>

      {/* PicsArt-Style Contextual Option Drawer (Directly above tool rail) */}
      {activeTool && (
        <div className="shrink-0 bg-white/98 dark:bg-slate-900/98 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-8px_24px_-8px_rgba(0,0,0,0.12)] max-h-[36vh] overflow-y-auto px-3.5 py-3 space-y-3 animate-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5 text-primary-600" />
              {activeTool === 'colors' && 'Accent Colors'}
              {activeTool === 'font' && 'Typography & Size'}
              {activeTool === 'align' && 'Alignment & Headings'}
              {activeTool === 'spacing' && 'Spacing & Page Format'}
              {activeTool === 'photo' && 'Profile Photo Styling'}
              {activeTool === 'template' && 'Switch Template'}
            </span>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 inline-flex items-center gap-1"
            >
              <span>Done</span>
              <X className="h-3 w-3" />
            </button>
          </div>

          {activeTool === 'colors' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {CV_COLOR_SWATCHES.map((swatch) => {
                  const isActive = config.primaryColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => onChangeConfig('primaryColor', swatch.hex, true)}
                      className={`h-9 w-9 rounded-full shrink-0 border-2 flex items-center justify-center transition-transform ${
                        isActive
                          ? 'border-slate-900 dark:border-white ring-2 ring-primary-500 scale-105'
                          : 'border-white dark:border-slate-700 shadow-xs'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                      title={swatch.label}
                    >
                      {isActive && <Check className="h-4 w-4 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.primaryColor}
                  onChange={(e) => onChangeConfig('primaryColor', e.target.value, false)}
                  className="h-8 w-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-0.5 cursor-pointer shrink-0"
                />
                <Input
                  value={config.primaryColor}
                  onChange={(e) => onChangeConfig('primaryColor', e.target.value, false)}
                  placeholder="#2563EB"
                  className="font-mono text-xs h-8"
                />
              </div>
            </div>
          )}

          {activeTool === 'font' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {CV_FONT_OPTIONS.map((f) => {
                  const active = config.fontFamily === f.value;
                  return (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => onChangeConfig('fontFamily', f.value, true)}
                      style={{ fontFamily: `"${f.value}", sans-serif` }}
                      className={`shrink-0 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                        active
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-bold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70'
                      }`}
                    >
                      {f.short}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-600 dark:text-slate-300">Base Font Size</span>
                  <span className="font-bold text-primary-600">{config.fontSizePt} pt</span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="14"
                  step="0.5"
                  value={config.fontSizePt}
                  onChange={(e) => onChangeConfig('fontSizePt', parseFloat(e.target.value), false)}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary-600"
                />
              </div>
            </div>
          )}

          {activeTool === 'align' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Body Text Alignment
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { key: 'left', label: 'Left Align' },
                      { key: 'justify', label: 'Justify' },
                      { key: 'center', label: 'Centered' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onChangeConfig('textAlign', item.key, true)}
                      className={`py-1.5 px-2 rounded-xl border text-xs font-semibold transition-colors ${
                        (config.textAlign || 'left') === item.key
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Section Heading Style
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { key: 'uppercase', label: 'UPPERCASE' },
                      { key: 'capitalize', label: 'Title Case' },
                      { key: 'underlined', label: 'Underlined' },
                      { key: 'bordered', label: 'Left Accent' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onChangeConfig('headingStyle', item.key, true)}
                      className={`py-1.5 px-2 rounded-xl border text-xs font-semibold transition-colors ${
                        (config.headingStyle || 'uppercase') === item.key
                          ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTool === 'spacing' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-600 dark:text-slate-300">Document Spacing Scale</span>
                  <span className="font-bold text-primary-600">{config.spacingScale}x</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="1.2"
                  step="0.05"
                  value={config.spacingScale}
                  onChange={(e) => onChangeConfig('spacingScale', parseFloat(e.target.value), false)}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Compact (1.3)', val: 1.3 },
                  { label: 'Standard (1.45)', val: 1.45 },
                  { label: 'Relaxed (1.65)', val: 1.65 },
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => onChangeConfig('lineHeight', item.val, true)}
                    className={`py-1.5 px-1.5 rounded-xl border text-[11px] font-semibold transition-colors ${
                      (config.lineHeight || 1.45) === item.val
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500">Page Format:</span>
                {(['A4', 'LETTER'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onChangeConfig('pageSize', sz, true)}
                    className={`px-3 py-1 rounded-lg border text-xs font-semibold ${
                      config.pageSize === sz
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'photo' && supportsPhoto && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Show Photo on CV
                </span>
                <Switch
                  checked={config.showPhoto}
                  onChange={(checked) => onChangeConfig('showPhoto', checked, true)}
                />
              </div>
              {config.showPhoto && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 block">Position</span>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                      {(['left', 'center', 'right'] as const).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => onChangeConfig('photoPosition', pos, true)}
                          className={`flex-1 py-1 text-[11px] font-semibold rounded capitalize ${
                            (config.photoPosition || 'right') === pos
                              ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs'
                              : 'text-slate-500'
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 block">Shape</span>
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                      {(['circle', 'rounded', 'square'] as const).map((shp) => (
                        <button
                          key={shp}
                          type="button"
                          onClick={() => onChangeConfig('photoShape', shp, true)}
                          className={`flex-1 py-1 text-[11px] font-semibold rounded capitalize ${
                            (config.photoShape || 'rounded') === shp
                              ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs'
                              : 'text-slate-500'
                          }`}
                        >
                          {shp}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTool === 'template' && (
            <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Active Design
                </p>
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {templateName}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={onOpenTemplateSwitcher}
                leftIcon={<LayoutGrid className="h-3.5 w-3.5" />}
                className="shrink-0 text-xs"
              >
                Browse 108+
              </Button>
            </div>
          )}
        </div>
      )}

      {/* PicsArt-Style Bottom Tool Rail */}
      <div className="shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around gap-1 overflow-x-auto no-scrollbar">
        {tools.map((tool) => {
          const active = activeTool === tool.key;
          return (
            <button
              key={tool.key}
              type="button"
              onClick={() => toggleTool(tool.key)}
              className={`min-w-[54px] flex flex-col items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl transition-all ${
                active
                  ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 font-bold ring-1 ring-primary-200 dark:ring-primary-800'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
              }`}
            >
              {tool.icon}
              <span className="text-[10px] leading-none">{tool.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

