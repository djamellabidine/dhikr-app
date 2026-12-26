import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import * as pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs';
import { Loader2, ZoomIn, ZoomOut, AlertCircle } from 'lucide-react';

// Bind the worker handler in-bundle so Android WebView, iOS, and offline PWA never fail loading external .mjs workers
if (typeof globalThis !== 'undefined' && !globalThis.pdfjsWorker) {
  globalThis.pdfjsWorker = pdfjsWorker;
}

function PdfPageCanvas({ pdfDoc, pageNum, scale, containerWidth }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const [rendered, setRendered] = useState(false);
  const [shouldRender, setShouldRender] = useState(
    () => pageNum <= 3 || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const el = hostRef.current;
    if (!el || shouldRender || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRender]);

  useEffect(() => {
    if (!shouldRender || !pdfDoc) return;
    let cancelled = false;
    let renderTask = null;

    pdfDoc
      .getPage(pageNum)
      .then((page) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(containerWidth - 16, 280);
        const fitScale = (targetWidth / baseViewport.width) * scale;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: fitScale });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport });
        return renderTask.promise;
      })
      .then(() => {
        if (!cancelled) setRendered(true);
      })
      .catch(() => {
        // Ignore cancelled render errors
      });

    return () => {
      cancelled = true;
      if (renderTask?.cancel) {
        try {
          renderTask.cancel();
        } catch {
          // Ignore cancel errors
        }
      }
    };
  }, [shouldRender, pdfDoc, pageNum, scale, containerWidth]);

  return (
    <div
      ref={hostRef}
      className="w-full flex flex-col items-center py-1.5"
    >
      <div
        className="rounded-2xl overflow-hidden shadow-sm border bg-white relative flex items-center justify-center"
        style={{
          borderColor: 'var(--border-color)',
          minHeight: rendered ? undefined : '340px',
          minWidth: rendered ? undefined : '280px',
        }}
      >
        <canvas ref={canvasRef} className="block max-w-full h-auto" />
        {!rendered && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        )}
      </div>
      <span className="text-[11px] font-bold mt-1.5" style={{ color: 'var(--text-muted)' }}>
        {pageNum}
      </span>
    </div>
  );
}

export default function PdfCanvasViewer({ url = '/jawami-al-dua.pdf', fallbackUrl }) {
  const scrollContainerRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1);
  const [containerWidth, setContainerWidth] = useState(360);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const updateWidth = () => {
      if (scrollContainerRef.current) {
        setContainerWidth(scrollContainerRef.current.clientWidth || window.innerWidth);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchPdfBytes = async (targetUrl) => {
      const res = await fetch(targetUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error('Unexpected HTML response');
      }
      return new Uint8Array(await res.arrayBuffer());
    };

    const loadPdf = async () => {
      try {
        let data;
        try {
          data = await fetchPdfBytes(url);
        } catch {
          if (!fallbackUrl) throw new Error('Failed to load PDF');
          data = await fetchPdfBytes(fallbackUrl);
        }
        const doc = await pdfjsLib.getDocument({ data }).promise;
        if (!cancelled) {
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    };
    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [url, fallbackUrl]);

  return (
    <div
      ref={scrollContainerRef}
      className="w-full h-full flex flex-col overflow-hidden"
    >
      {/* Zoom & Page Count Toolbar */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b shrink-0"
        style={{
          backgroundColor: 'var(--bg-evidence)',
          borderColor: 'var(--border-color)',
        }}
      >
        <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
          {numPages > 0 ? `${numPages} صفحة` : '...'}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold tabular-nums w-11 text-center" style={{ color: 'var(--text-primary)' }}>
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable PDF Pages */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-3">
        {loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ color: 'var(--text-muted)' }}>
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--accent-gold)' }} />
            <span className="text-xs font-bold">جاري تحميل كتاب جوامع الدعاء...</span>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center gap-3">
            <AlertCircle className="w-8 h-8 text-amber-500" />
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              تعذر عرض الملف داخلياً. يمكنك تحميله أو فتحه بالزر أعلاه.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          pdfDoc &&
          Array.from({ length: numPages }, (_, idx) => (
            <PdfPageCanvas
              key={idx + 1}
              pdfDoc={pdfDoc}
              pageNum={idx + 1}
              scale={scale}
              containerWidth={containerWidth}
            />
          ))}
      </div>
    </div>
  );
}
