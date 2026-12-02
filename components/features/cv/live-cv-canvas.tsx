'use client';

import React, { useRef, useState, useEffect } from 'react';
import { CvRenderer } from '@/lib/renderer/CvRenderer';
import type { CvData, CvConfig } from '@/lib/cv/schema';

interface LiveCvCanvasProps {
  templateKey: string;
  data: CvData | any;
  config: CvConfig | any;
  scale?: number;
  autoFitWidth?: boolean;
  showPageBreakGuide?: boolean;
  className?: string;
}

/**
 * Zero-latency client-side live CV renderer with exact A4/Letter scaling
 * and an optional Page 1 -> Page 2 boundary guide line.
 */
export function LiveCvCanvas({
  templateKey,
  data,
  config,
  scale: controlledScale,
  autoFitWidth = false,
  showPageBreakGuide = true,
  className = '',
}: LiveCvCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pageMeasureRef = useRef<HTMLDivElement>(null);

  const isLetter = config?.pageSize === 'LETTER';
  const pageWidthPx = isLetter ? 816 : 794;
  const pageHeightPx = isLetter ? 1056 : 1123;

  const [autoScale, setAutoScale] = useState<number>(controlledScale ?? 0.45);
  const [contentHeightPx, setContentHeightPx] = useState<number>(pageHeightPx);

  useEffect(() => {
    if (!autoFitWidth) return;
    const el = wrapperRef.current;
    if (!el) return;

    const recalc = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setAutoScale(Math.min(1.2, Math.max(0.28, w / pageWidthPx)));
      }
    };
    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [autoFitWidth, pageWidthPx]);

  useEffect(() => {
    const el = pageMeasureRef.current;
    if (!el) return;
    const measure = () => {
      if (el.scrollHeight > 0) {
        setContentHeightPx(el.scrollHeight);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [templateKey, data, config]);

  const effectiveScale = autoFitWidth ? autoScale : controlledScale ?? 0.65;
  const totalHeightPx = Math.max(pageHeightPx, contentHeightPx);
  const spillsOverOnePage = contentHeightPx > pageHeightPx + 14;

  return (
    <div
      ref={wrapperRef}
      className={`relative bg-white select-none overflow-hidden ${className}`}
      style={{
        width: autoFitWidth ? '100%' : `${Math.round(pageWidthPx * effectiveScale)}px`,
        height: `${Math.round(totalHeightPx * effectiveScale)}px`,
      }}
    >
      <div
        ref={pageMeasureRef}
        className="origin-top-left bg-white relative"
        style={{
          width: `${pageWidthPx}px`,
          minHeight: `${pageHeightPx}px`,
          transform: `scale(${effectiveScale})`,
          transformOrigin: 'top left',
        }}
      >
        <CvRenderer templateKey={templateKey} data={data} config={config} />

        {/* Subtle Page 1 -> Page 2 Break Indicator */}
        {showPageBreakGuide && spillsOverOnePage && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: `${pageHeightPx}px`,
              left: 0,
              right: 0,
              borderTop: '2px dashed rgba(244, 63, 94, 0.55)',
              pointerEvents: 'none',
              zIndex: 20,
              display: 'flex',
              justifyContent: 'flex-end',
              paddingRight: '12px',
            }}
          >
            <span
              style={{
                backgroundColor: '#e11d48',
                color: '#ffffff',
                fontSize: '10px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '0 0 6px 6px',
                letterSpacing: '0.4px',
              }}
            >
              PAGE 2 STARTS BELOW · Use Fit to 1 Page to tighten
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

