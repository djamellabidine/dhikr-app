import React, { Suspense, lazy } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Compass,
  Sunrise,
  Droplets,
  Home,
  Utensils,
  Plane,
  Volume2,
  CloudRain,
  HeartHandshake,
  Shield,
  BookOpen,
  MoonStar,
  Hand,
  ScrollText,
  FileText,
  Download,
  ExternalLink,
  Minus,
  Plus,
} from 'lucide-react';
import GoldenNumberBadge from './GoldenNumberBadge';
import JawamiQuranCard from './JawamiQuranCard';
import categories from '../data/other_categories.json';
import rulesData from '../data/rules_etiquette.json';

const PdfCanvasViewer = lazy(() => import('./PdfCanvasViewer'));

const REMOTE_PDF_URL =
  'https://cdn.jsdelivr.net/gh/djamellabidine/dhikr-app@main/public/jawami-al-dua.pdf';

async function handleSaveOrSharePdf(e) {
  if (e?.stopPropagation) e.stopPropagation();
  const isCapacitor = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
  try {
    const res = await fetch('/jawami-al-dua.pdf');
    if (res.ok) {
      const blob = await res.blob();
      const file = new File([blob], 'jawami-al-dua.pdf', { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'جوامع الدعاء',
          files: [file],
        });
        return;
      }
      if (!isCapacitor) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'جوامع-الدعاء.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        return;
      }
    }
  } catch {
    // Fallback to remote CDN link in browser
  }
  window.open(REMOTE_PDF_URL, '_blank', 'noopener,noreferrer');
}

const ICON_MAP = {
  Sparkles,
  MoonStar,
  Compass,
  Sunrise,
  Droplets,
  Home,
  Utensils,
  Plane,
  Volume2,
  CloudRain,
  HeartHandshake,
  Shield,
  BookOpen,
  Hand,
};

export default function OtherAdhkarView({
  language,
  t,
  allAdhkar,
  settings,
  onUpdateSettings,
  selectedSubCategory,
  showRulesPage,
  showJawamiPdf = false,
  onSelectSubCategory,
  onOpenRules,
  onOpenJawamiPdf,
  onCloseJawamiPdf,
  onBack,
}) {
  const isRtl = language === 'ar';

  if (showJawamiPdf) {
    return (
      <div className="w-full max-w-4xl mx-auto px-0 sm:px-4 pb-0 sm:pb-6 pt-2 flex flex-col gap-2.5 h-[calc(100dvh-4.25rem)]">
        <div className="flex items-center justify-between gap-2 flex-wrap px-3 sm:px-0 shrink-0">
          <button
            type="button"
            onClick={onCloseJawamiPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
          >
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{t.back}</span>
          </button>

          <h1
            className="text-sm sm:text-lg font-bold text-center truncate flex-1 min-w-0"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.other.jawamiDuaTitle}
          </h1>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSaveOrSharePdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">{t.other.downloadPdfBtn}</span>
            </button>
            <a
              href={REMOTE_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--accent-gold)',
                border: '1px solid var(--border-color)',
              }}
              aria-label={t.other.openPdfBtn}
              title={t.other.openPdfBtn}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div
          className="flex-1 w-full min-h-0 sm:rounded-3xl overflow-hidden shadow-sm border-t sm:border"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                جاري تحميل العارض...
              </div>
            }
          >
            <PdfCanvasViewer url="/jawami-al-dua.pdf" fallbackUrl={REMOTE_PDF_URL} />
          </Suspense>
        </div>
      </div>
    );
  }

  if (showRulesPage) {
    return (
      <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pb-12 pt-3 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
          >
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{t.back}</span>
          </button>

          <h1
            className="text-sm sm:text-lg font-bold text-center truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {rulesData.important_rules.title[language] || rulesData.important_rules.title.ar}
          </h1>

          <div className="w-12 sm:w-16 shrink-0" />
        </div>

        <div className="space-y-3">
          {rulesData.important_rules.items.map((rule, index) => (
            <div
              key={rule.id}
              className="rounded-2xl p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  <GoldenNumberBadge number={index + 1} size={32} />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                    {rule.title[language] || rule.title.ar}
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {rule.description[language] || rule.description.ar}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Subcategory List View — displays all adhkar in a vertical list without counters or Next/Prev pagination
  if (selectedSubCategory) {
    const activeCat = categories.find((c) => c.id === selectedSubCategory);
    const catTitle = activeCat
      ? activeCat.title[language] || activeCat.title.ar
      : '';
    const subItems = allAdhkar.filter(
      (item) => item.category === 'other' && item.sub_category === selectedSubCategory
    );

    return (
      <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pb-12 pt-3 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
          >
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{t.back}</span>
          </button>

          <div className="text-center flex-1 min-w-0 px-1">
            <h1 className="text-sm sm:text-lg font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {catTitle}
            </h1>
            <p className="text-[11px] sm:text-xs" style={{ color: 'var(--text-muted)' }}>
              {subItems.length} {t.other.itemsCount}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  fontSize: Math.max(18, settings.fontSize - 2),
                })
              }
              aria-label="Decrease font size"
              className="p-2 rounded-xl cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  fontSize: Math.min(34, settings.fontSize + 2),
                })
              }
              aria-label="Increase font size"
              className="p-2 rounded-xl cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Vertical List of Adhkar */}
        <div className="space-y-3.5">
          {subItems.map((item, idx) =>
            item.is_quran_card ? (
              <JawamiQuranCard
                key={item.id}
                item={item}
                indexNumber={idx + 1}
                riwayah={settings.quranRiwayah || 'warsh'}
                onChangeRiwayah={(next) =>
                  onUpdateSettings({ ...settings, quranRiwayah: next })
                }
                language={language}
                t={t}
                settings={settings}
                currentTarget={item.count || 1}
              />
            ) : (
            <article
              key={item.id}
              className="rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col gap-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <GoldenNumberBadge number={idx + 1} size={34} />
                  {item.count > 1 && item.sub_category !== 'after-prayer' && (
                    <span
                      className="text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {item.count} {t.reader.times}
                      {item.alt_count ? ` / ${item.alt_count}` : ''}
                    </span>
                  )}
                </div>
              </div>

              <div dir="rtl" className="text-right">
                <p
                  className="font-arabic-script whitespace-pre-line break-words"
                  style={{
                    fontSize: `${settings.fontSize}px`,
                    color: 'var(--text-primary)',
                    lineHeight: 2.05,
                  }}
                >
                  {item.arabic_text}
                </p>
              </div>

              {language !== 'ar' && (
                <div
                  className="space-y-2 pt-3 border-t"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  {settings.showTransliteration && item.transliteration && (
                    <div>
                      <div
                        className="text-[11px] font-bold uppercase tracking-wider mb-0.5"
                        style={{ color: 'var(--accent-gold)' }}
                      >
                        {t.reader.transliterationLabel}
                      </div>
                      <p
                        className="text-sm italic leading-relaxed break-words"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {item.transliteration}
                      </p>
                    </div>
                  )}
                  <div>
                    <div
                      className="text-[11px] font-bold uppercase tracking-wider mb-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t.reader.translationLabel}
                    </div>
                    <p
                      className="text-sm sm:text-base leading-relaxed whitespace-pre-line break-words"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {item.translations?.[language] || item.translations?.en}
                    </p>
                  </div>
                </div>
              )}

              {item.sub_category === 'after-prayer' && (
                <div className="flex justify-center">
                  <span
                    className="inline-flex items-center justify-center text-center text-base sm:text-lg font-extrabold px-5 py-2 rounded-full"
                    style={{
                      backgroundColor: 'var(--accent-gold-soft)',
                      color: 'var(--accent-gold)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    {item.count}
                    {item.alt_count ? ` / ${item.alt_count}` : ''}{' '}
                    {item.count === 1 ? t.reader.time : t.reader.times}
                    {item.count_note && (
                      <>{item.count_note?.[language] || item.count_note?.ar}</>
                    )}
                  </span>
                </div>
              )}

              <div
                className="rounded-2xl p-3.5 sm:p-4"
                style={{
                  backgroundColor: 'var(--bg-evidence)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
                  <span className="text-[11px] font-bold" style={{ color: 'var(--accent-gold)' }}>
                    {t.reader.evidenceLabel}
                  </span>
                </div>
                <p
                  className="text-xs sm:text-[13px] leading-relaxed break-words"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {item.evidence?.[language] || item.evidence?.ar}
                </p>
              </div>
            </article>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pb-12 pt-3 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-color)',
          }}
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span>{t.back}</span>
        </button>

        <div className="text-center min-w-0">
          <h1 className="text-sm sm:text-lg font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {t.other.title}
          </h1>
          <p className="text-[11px] sm:text-xs truncate" style={{ color: 'var(--text-muted)' }}>
            {t.other.subtitle}
          </p>
        </div>

        <div className="w-12 sm:w-16 shrink-0" />
      </div>

      {/* Important Rules & Etiquette Featured Card */}
      <button
        type="button"
        onClick={onOpenRules}
        className="w-full text-start rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 transition-transform active:scale-[0.995] cursor-pointer"
        style={{
          backgroundColor: 'var(--accent-gold-soft)',
          border: '1px solid var(--accent-gold)',
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--bg-card)', color: 'var(--accent-gold)' }}
          >
            <ScrollText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {t.other.importantRulesTitle}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t.other.importantRulesSubtitle}
            </p>
          </div>
        </div>
        {isRtl ? (
          <ChevronLeft className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
        ) : (
          <ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
        )}
      </button>

      {/* Jawami al-Dua PDF Featured Card */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpenJawamiPdf}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenJawamiPdf?.();
          }
        }}
        className="w-full text-start rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 transition-transform active:scale-[0.995] cursor-pointer"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1.5px solid var(--accent-primary)',
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--accent-primary)' }}
          >
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.other.jawamiDuaTitle}
              </h2>
              <span
                className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--accent-gold-soft)',
                  color: 'var(--accent-gold)',
                }}
              >
                PDF
              </span>
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t.other.jawamiDuaSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSaveOrSharePdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.other.downloadPdfBtn}</span>
          </button>
          {isRtl ? (
            <ChevronLeft className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          ) : (
            <ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          )}
        </div>
      </div>

      {/* 12 Daily Categories Grid — Pure Adhkar without counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {categories.map((cat) => {
          const IconComponent = ICON_MAP[cat.icon] || BookOpen;
          const catItems = allAdhkar.filter(
            (item) => item.category === 'other' && item.sub_category === cat.id
          );

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectSubCategory(cat.id)}
              className="text-start rounded-2xl p-4 flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                border:
                  selectedSubCategory === cat.id
                    ? '1px solid var(--accent-gold)'
                    : '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <IconComponent className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div
                    className="text-sm font-bold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {cat.title[language] || cat.title.ar}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {catItems.length} {t.other.itemsCount}
                  </div>
                </div>
              </div>
              {isRtl ? (
                <ChevronLeft className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
              ) : (
                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
