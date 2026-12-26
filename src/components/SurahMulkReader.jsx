import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Languages,
  CheckCircle2,
  Minus,
  Plus,
} from 'lucide-react';
import surahMulk from '../data/surah_mulk.json';

function toArabicDigits(num) {
  return String(num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
}

export default function SurahMulkReader({
  language,
  t,
  settings,
  onUpdateSettings,
  mulkRead,
  onToggleMulkRead,
  onBack,
  embedded = false,
}) {
  const isRtl = language === 'ar';
  const showMeaning = language !== 'ar' && settings.showSurahTranslation;

  const content = (
    <div
      className="rounded-3xl p-4 sm:p-7 shadow-sm"
      style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
      }}
    >
      {/* Embedded Header Info */}
      {embedded && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div>
            <h2 className="text-base sm:text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              {surahMulk.title[language] || surahMulk.title.ar}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.mulk.versesCount}
            </p>
          </div>
          {language !== 'ar' && (
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  showSurahTranslation: !settings.showSurahTranslation,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: showMeaning ? 'var(--accent-gold-soft)' : 'var(--bg-subtle)',
                color: showMeaning ? 'var(--accent-gold)' : 'var(--text-secondary)',
              }}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{showMeaning ? t.mulk.hideTranslation : t.mulk.showTranslation}</span>
            </button>
          )}
        </div>
      )}

      {/* Isti'adhah & Basmalah */}
      <div
        dir="rtl"
        className="text-center pb-5 mb-5 border-b space-y-2"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <p
          className="font-arabic-script text-sm sm:text-base font-semibold"
          style={{ color: 'var(--text-muted)' }}
        >
          أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ
        </p>
        <p
          className="font-quran font-bold"
          style={{
            fontSize: `${Math.min(settings.fontSize + 2, 32)}px`,
            color: 'var(--accent-gold)',
          }}
        >
          {surahMulk.basmalah}
        </p>
      </div>

      {/* Continuous Mushaf flow or Verse-by-Verse with meaning */}
      {!showMeaning ? (
        <div dir="rtl" className="text-justify leading-loose">
          <p
            className="font-quran break-words"
            style={{
              fontSize: `${settings.fontSize}px`,
              color: 'var(--text-primary)',
              lineHeight: 2.25,
            }}
          >
            {surahMulk.ayahs.map((ayah) => (
              <React.Fragment key={ayah.number}>
                <span>{ayah.ar}</span>{' '}
                <span
                  className="inline-flex items-center justify-center mx-1 font-bold"
                  style={{
                    color: 'var(--accent-gold)',
                    fontSize: `${Math.max(settings.fontSize - 3, 16)}px`,
                  }}
                >
                  ﴿{toArabicDigits(ayah.number)}﴾
                </span>{' '}
              </React.Fragment>
            ))}
          </p>
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
          {surahMulk.ayahs.map((ayah) => (
            <div
              key={ayah.number}
              className="py-4 first:pt-0 last:pb-0 flex flex-col gap-2"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p
                dir="rtl"
                className="font-quran text-right break-words"
                style={{
                  fontSize: `${settings.fontSize}px`,
                  color: 'var(--text-primary)',
                  lineHeight: 2.05,
                }}
              >
                {ayah.ar}{' '}
                <span style={{ color: 'var(--accent-gold)' }}>
                  ﴿{toArabicDigits(ayah.number)}﴾
                </span>
              </p>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="font-bold mr-1.5" style={{ color: 'var(--accent-gold)' }}>
                  {ayah.number}.
                </span>
                {ayah[language] || ayah.en}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Evidence Box at the bottom of Surah Al-Mulk */}
      <div
        className="rounded-2xl p-3.5 sm:p-4 mt-7"
        style={{
          backgroundColor: 'var(--bg-evidence)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div className="flex items-center gap-1.5 mb-1">
          <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
          <span className="text-xs font-bold" style={{ color: 'var(--accent-gold)' }}>
            {t.reader.evidenceLabel}
          </span>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {surahMulk.evidence[language] || surahMulk.evidence.ar}
        </p>
      </div>

      {/* Mark Read Today Button */}
      <div className="mt-5 flex justify-center">
        <button
          type="button"
          onClick={onToggleMulkRead}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer"
          style={{
            backgroundColor: mulkRead ? 'var(--accent-gold-soft)' : 'var(--accent-primary)',
            color: mulkRead ? 'var(--accent-gold)' : '#FFFFFF',
            border: mulkRead ? '1px solid var(--accent-gold)' : '1px solid transparent',
          }}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{mulkRead ? t.mulk.readCompleted : t.mulk.readDone}</span>
        </button>
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pb-12 pt-3 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-color)',
          }}
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span>{t.back}</span>
        </button>

        <div className="text-center">
          <h1 className="text-base sm:text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            {surahMulk.title[language] || surahMulk.title.ar}
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {t.mulk.versesCount}
          </p>
        </div>

        <div className="flex items-center gap-1">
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
          {language !== 'ar' && (
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  showSurahTranslation: !settings.showSurahTranslation,
                })
              }
              title={showMeaning ? t.mulk.hideTranslation : t.mulk.showTranslation}
              className="p-2 rounded-xl cursor-pointer"
              style={{
                backgroundColor: showMeaning ? 'var(--accent-gold-soft)' : 'var(--bg-card)',
                color: showMeaning ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Languages className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {content}
    </div>
  );
}
