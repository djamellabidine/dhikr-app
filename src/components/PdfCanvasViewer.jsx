import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

const TOTAL_PAGES = 50;
const CDN_PAGES_BASE =
  'https://cdn.jsdelivr.net/gh/djamellabidine/dhikr-app@main/public/jawami-pages';

const PAGE_NUMBERS = Array.from({ length: TOTAL_PAGES }, (_, index) => index + 1);

/**
 * Renders a single pre-rendered page image from jawami-al-dua.pdf with
 * exact aspect ratio preservation and CDN fallback on load error.
 */
function JawamiPageImage({ pageNum, scale, onVisible }) {
  const pageCode = String(pageNum).padStart(2, '0');
  const localSrc = `/jawami-pages/page-${pageCode}.webp`;
  const cdnSrc = `${CDN_PAGES_BASE}/page-${pageCode}.webp`;
  const [src, setSrc] = useState(localSrc);
  const [loaded, setLoaded] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onVisible?.(pageNum);
        }
      },
      { threshold: 0.45 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNum, onVisible]);

  const handleError = () => {
    if (src !== cdnSrc) {
      setSrc(cdnSrc);
    }
  };

  return (
    <div
      ref={containerRef}
      data-page-number={pageNum}
      className="mx-auto rounded-lg overflow-hidden shadow-md bg-white relative"
      style={{
        width: `${Math.round(scale * 100)}%`,
        minWidth: '280px',
        aspectRatio: '576 / 720',
        border: '1px solid rgba(0, 0, 0, 0.08)',
      }}
    >
      {!loaded && (
        <div
          className="absolute inset-0 flex items-center justify-center text-xs font-bold animate-pulse"
          style={{ color: '#6b7280', backgroundColor: '#ffffff' }}
        >
          صفحة {pageNum}
        </div>
      )}
      <img
        src={src}
        alt={`من جوامع الدعاء - صفحة ${pageNum}`}
        loading={pageNum <= 3 ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className="w-full h-full object-contain block select-none"
      />
    </div>
  );
}

/**
 * High-fidelity viewer for /jawami-al-dua.pdf using lossless-precision
 * PDFium-rendered page images so Arabic calligraphy & diacritics display
 * identically across Web, Android WebView, and iOS Safari.
 */
export default function PdfCanvasViewer() {
  const [scale, setScale] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const scrollContainerRef = useRef(null);

  const handleJumpToPage = (targetPage) => {
    const num = Math.min(TOTAL_PAGES, Math.max(1, targetPage));
    const el = scrollContainerRef.current?.querySelector(`[data-page-number="${num}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setCurrentPage(num);
    }
  };

  return (
    <div className="w-full h-full flex flex-col" style={{ backgroundColor: 'var(--bg-secondary)' }}>
      {/* Viewer Controls Bar */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b shrink-0 gap-2"
        style={{
          backgroundColor: 'var(--bg-evidence)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {currentPage} / {TOTAL_PAGES} صفحة
          </span>
          <select
            aria-label="الانتقال إلى صفحة"
            value={currentPage}
            onChange={(e) => handleJumpToPage(Number(e.target.value))}
            className="text-xs font-bold rounded-lg px-2 py-1 border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-color)',
            }}
          >
            {PAGE_NUMBERS.map((num) => (
              <option key={num} value={num}>
                ص {num}
              </option>
            ))}
          </select>
        </div>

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

      {/* Scrollable High-Fidelity PDF Pages */}
      <div ref={scrollContainerRef} className="flex-1 overflow-auto px-2 py-3 space-y-3">
        {PAGE_NUMBERS.map((pageNum) => (
          <JawamiPageImage
            key={pageNum}
            pageNum={pageNum}
            scale={scale}
            onVisible={setCurrentPage}
          />
        ))}
      </div>
    </div>
  );
}
