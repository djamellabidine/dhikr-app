import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  BookOpen,
  Layers,
  FileText,
  ExternalLink,
} from 'lucide-react';

const TOTAL_PAGES = 50;
const CDN_PAGES_BASE =
  'https://cdn.jsdelivr.net/gh/djamellabidine/dhikr-app@main/public/jawami-pages';

const PAGE_NUMBERS = Array.from({ length: TOTAL_PAGES }, (_, index) => index + 1);

/**
 * Renders a single PDFium page with automatic fallback between local bundle
 * and jsDelivr CDN plus a clean retry control on failure.
 */
function JawamiPageSlide({ pageNum, scale, eager, onVisible }) {
  const pageCode = String(pageNum).padStart(2, '0');
  const localSrc = `/jawami-pages/page-${pageCode}.webp`;
  const cdnSrc = `${CDN_PAGES_BASE}/page-${pageCode}.webp`;

  const [src, setSrc] = useState(localSrc);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !onVisible || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onVisible(pageNum);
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
    } else {
      setFailed(true);
    }
  };

  const handleRetry = () => {
    setFailed(false);
    setLoaded(false);
    setSrc(`${localSrc}?t=${Date.now()}`);
  };

  return (
    <div
      ref={containerRef}
      data-page-number={pageNum}
      className="mx-auto rounded-xl overflow-hidden shadow-md bg-white relative"
      style={{
        width: `${Math.round(scale * 100)}%`,
        maxWidth: scale <= 1 ? '680px' : 'none',
        minWidth: '280px',
        aspectRatio: '576 / 720',
        border: '1px solid var(--border-color)',
      }}
    >
      {!loaded && !failed && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs font-bold"
          style={{ color: '#475569', backgroundColor: '#FFFFFF' }}
        >
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700">
            صفحة {pageNum} / {TOTAL_PAGES}
          </span>
        </div>
      )}

      {failed ? (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center"
          style={{ backgroundColor: '#FFFFFF', color: '#1E293B' }}
        >
          <p className="text-xs font-bold">تعذر تحميل الصفحة {pageNum}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      ) : (
        <img
          src={src}
          alt={`من جوامع الدعاء - صفحة ${pageNum}`}
          loading={eager || pageNum <= 5 ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className="w-full h-full object-contain block select-none"
        />
      )}
    </div>
  );
}

/**
 * Interactive PDF reader for /jawami-al-dua.pdf with:
 * 1. Continuous scroll & single-page book mode (works offline & across iOS/Android/Web without garbling Arabic).
 * 2. Optional native browser PDF frame toggle on desktop browsers.
 */
export default function PdfCanvasViewer({ url = '/jawami-al-dua.pdf', fallbackUrl }) {
  const [scale, setScale] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('scroll'); // 'scroll' | 'single' | 'native'
  const scrollContainerRef = useRef(null);

  const isCapacitor =
    typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
  const canUseNativeFrame =
    !isCapacitor && typeof window !== 'undefined' && window.innerWidth >= 768;

  const goToPage = (targetPage) => {
    const num = Math.min(TOTAL_PAGES, Math.max(1, targetPage));
    setCurrentPage(num);
    if (viewMode === 'scroll') {
      const el = scrollContainerRef.current?.querySelector(`[data-page-number="${num}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full h-full flex flex-col" style={{ backgroundColor: 'var(--bg-subtle)' }}>
      {/* Top Reader Controls Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between px-2.5 sm:px-3.5 py-2 border-b shrink-0 gap-2"
        style={{
          backgroundColor: 'var(--bg-evidence)',
          borderColor: 'var(--border-color)',
        }}
      >
        {/* Page Navigation & Jump */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="الصفحة السابقة"
            className="p-1.5 rounded-lg cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <select
            aria-label="الانتقال إلى صفحة"
            value={currentPage}
            onChange={(e) => goToPage(Number(e.target.value))}
            className="text-xs font-bold rounded-lg px-2 py-1 border cursor-pointer tabular-nums"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-color)',
            }}
          >
            {PAGE_NUMBERS.map((num) => (
              <option key={num} value={num}>
                ص {num} / {TOTAL_PAGES}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= TOTAL_PAGES}
            aria-label="الصفحة التالية"
            className="p-1.5 rounded-lg cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* View Mode & Zoom Controls */}
        <div className="flex items-center gap-1.5">
          {/* Toggle Scroll / Single Page */}
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'single' ? 'scroll' : 'single'))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
            style={{
              backgroundColor: viewMode === 'single' ? 'var(--accent-primary)' : 'var(--bg-card)',
              color: viewMode === 'single' ? '#FFFFFF' : 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
            title={viewMode === 'single' ? 'عرض جميع الصفحات' : 'صفحة بصفحة'}
          >
            {viewMode === 'single' ? (
              <>
                <Layers className="w-3.5 h-3.5" />
                <span>الكل</span>
              </>
            ) : (
              <>
                <BookOpen className="w-3.5 h-3.5" />
                <span>صفحة</span>
              </>
            )}
          </button>

          {canUseNativeFrame && (
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'native' ? 'scroll' : 'native'))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
              style={{
                backgroundColor: viewMode === 'native' ? 'var(--accent-primary)' : 'var(--bg-card)',
                color: viewMode === 'native' ? '#FFFFFF' : 'var(--text-primary)',
                border: '1px solid var(--border-color)',
              }}
              title="قارئ المتصفح"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
          )}

          {viewMode !== 'native' && (
            <>
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span
                className="text-xs font-bold tabular-nums w-10 text-center"
                style={{ color: 'var(--text-primary)' }}
              >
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
            </>
          )}
        </div>
      </div>

      {/* Main Viewer Body */}
      {viewMode === 'native' ? (
        <div className="flex-1 w-full min-h-0 flex flex-col">
          <iframe
            src={`${url}#toolbar=1&view=FitH`}
            title="جوامع الدعاء PDF"
            className="w-full flex-1 border-0 bg-white"
          />
          {fallbackUrl && (
            <div
              className="px-3 py-1.5 text-center border-t text-[11px]"
              style={{
                backgroundColor: 'var(--bg-evidence)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-muted)',
              }}
            >
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline"
                style={{ color: 'var(--accent-gold)' }}
              >
                <span>فتح الملف مباشرة في نافذة جديدة</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      ) : (
        <div ref={scrollContainerRef} className="flex-1 overflow-auto px-2 sm:px-4 py-3 space-y-3">
          {viewMode === 'single' ? (
            <JawamiPageSlide
              key={`single-${currentPage}`}
              pageNum={currentPage}
              scale={scale}
              eager
            />
          ) : (
            PAGE_NUMBERS.map((pageNum) => (
              <JawamiPageSlide
                key={pageNum}
                pageNum={pageNum}
                scale={scale}
                eager={pageNum <= 5}
                onVisible={setCurrentPage}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
