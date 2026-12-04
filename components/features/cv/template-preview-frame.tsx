'use client';

import React, { useRef, useState, useEffect } from 'react';

interface TemplatePreviewFrameProps {
  templateKey: string;
  thumbnailUrl?: string | null;
  className?: string;
  aspectRatio?: string;
}

export function TemplatePreviewFrame({
  templateKey,
  thumbnailUrl,
  className = '',
}: TemplatePreviewFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0.5);
  const [shouldLoad, setShouldLoad] = useState<boolean>(false);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [thumbFailed, setThumbFailed] = useState<boolean>(false);

  const hasCapturedImage =
    Boolean(thumbnailUrl) &&
    !thumbFailed &&
    (/^https?:\/\//i.test(String(thumbnailUrl)) || String(thumbnailUrl).includes('?v='));

  useEffect(() => {
    setThumbFailed(false);
    setLoaded(false);
  }, [templateKey, thumbnailUrl]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const containerWidth = el.clientWidth;
      if (containerWidth > 0) {
        setScale(containerWidth / 794);
      }
    };

    updateScale();

    const resizeObserver = new ResizeObserver(() => {
      updateScale();
    });
    resizeObserver.observe(el);

    // Lazy-mount preview only when near the viewport
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setShouldLoad(true);
            io?.disconnect();
          }
        },
        { rootMargin: '320px 0px' }
      );
      io.observe(el);
    } else {
      setShouldLoad(true);
    }

    return () => {
      resizeObserver.disconnect();
      io?.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-white select-none ${className}`}
    >
      {!loaded && (
        <div className="absolute inset-0 flex flex-col justify-between p-4 bg-gradient-to-br from-slate-50 to-slate-100 animate-pulse">
          <div className="space-y-2">
            <div className="h-3 w-2/3 bg-slate-200 rounded" />
            <div className="h-2 w-1/2 bg-slate-200 rounded" />
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-full bg-slate-200/80 rounded" />
            <div className="h-2 w-5/6 bg-slate-200/80 rounded" />
            <div className="h-2 w-4/6 bg-slate-200/80 rounded" />
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-full bg-slate-200/70 rounded" />
            <div className="h-2 w-3/4 bg-slate-200/70 rounded" />
          </div>
        </div>
      )}

      {shouldLoad && hasCapturedImage && (
        <img
          src={String(thumbnailUrl)}
          alt={`${templateKey} template preview`}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setThumbFailed(true);
            setLoaded(false);
          }}
          className={`w-full h-full object-cover object-top transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {shouldLoad && !hasCapturedImage && (
        <iframe
          src={`/api/templates/${templateKey}/sample-preview?raw=1`}
          title={`${templateKey} sample preview`}
          loading="lazy"
          tabIndex={-1}
          scrolling="no"
          onLoad={() => setLoaded(true)}
          className={`border-none pointer-events-none select-none absolute top-0 left-0 transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            width: '794px',
            height: '1123px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        />
      )}
    </div>
  );
}
