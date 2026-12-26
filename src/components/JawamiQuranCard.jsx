import React from 'react';
import { Repeat, RotateCcw } from 'lucide-react';
import CircularCounter from './CircularCounter';

function renderColoredQuranText(text) {
  if (!text) return null;
  const lines = text.split('\n');

  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    if (!trimmed) return null;
    // Pre-verse headers like "سورة الإخلاص" or "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ" or Ta'awwudh
    if (
      trimmed.startsWith('أَعُوذُ بِاللَّهِ') ||
      trimmed.startsWith('بِسْمِ اللَّهِ') ||
      trimmed.startsWith('بِسۡمِ') ||
      trimmed.startsWith('سورة ')
    ) {
      return (
        <div
          key={`line-${lineIdx}`}
          className="text-center font-arabic-script font-bold mb-2"
          style={{
            color: 'var(--text-primary)',
            fontSize: '0.84em',
          }}
        >
          {trimmed}
        </div>
      );
    }

    return (
      <div
        key={`line-${lineIdx}`}
        className="text-center font-arabic-script font-bold leading-[2.1] break-words"
        style={{ color: 'var(--text-primary)' }}
      >
        {trimmed}
      </div>
    );
  });
}

export default function JawamiQuranCard({
  item,
  indexNumber,
  riwayah = 'warsh',
  onChangeRiwayah,
  language = 'ar',
  t,
  settings,
  // Interactive counter props (optional — present in DhikrReader, omitted in OtherAdhkarView / SurahMulkReader)
  showCounter = false,
  currentCount = 0,
  currentTarget = 1,
  isCurrentDone = false,
  pulseKey = 0,
  onCardTap,
  onResetItem,
  onSwitchTarget,
  subGroupLabel,
}) {
  const displayTitle =
    item.card_title?.[language] || item.card_title?.ar || (language === 'ar' ? 'آيات الأذكار' : 'Quranic Adhkar');

  const displayText =
    riwayah === 'warsh' && item.warsh_text ? item.warsh_text : item.arabic_text;

  const evidenceText = item.evidence?.[language] || item.evidence?.ar || '';

  return (
    <article
      role={showCounter ? 'button' : undefined}
      tabIndex={showCounter ? 0 : undefined}
      onClick={showCounter ? onCardTap : undefined}
      onKeyDown={
        showCounter
          ? (e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onCardTap?.();
              }
            }
          : undefined
      }
      className={`rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col gap-4 transition-all ${
        showCounter ? 'select-none cursor-pointer active:scale-[0.992]' : ''
      }`}
      style={{
        backgroundColor: 'var(--bg-card)',
        color: 'var(--text-primary)',
        border: isCurrentDone
          ? '1.5px solid var(--accent-gold)'
          : '1px solid var(--border-color)',
      }}
    >
      {/* Top Jawami Header Bar + Number Circle + Riwayah Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Crimson Pill & Circle Badge */}
        <div className="inline-flex items-center">
          <div
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center font-extrabold text-sm sm:text-base shrink-0 z-10 shadow-xs"
            style={{
              backgroundColor: 'var(--jawami-badge-bg)',
              border: '2px solid var(--jawami-accent)',
              color: 'var(--jawami-badge-text)',
            }}
          >
            {indexNumber}
          </div>
          <div
            className="px-4 py-1.5 rounded-full font-bold text-xs sm:text-sm text-white -ms-3 ps-5 shadow-xs"
            style={{ backgroundColor: 'var(--jawami-accent)' }}
          >
            {displayTitle}
          </div>
        </div>

        {/* Controls row (Riwayah toggle, repeat badge, reset) */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="inline-flex rounded-xl p-0.5 gap-0.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
            }}
          >
            <button
              type="button"
              onClick={() => onChangeRiwayah?.('warsh')}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: riwayah === 'warsh' ? 'var(--jawami-accent)' : 'transparent',
                color: riwayah === 'warsh' ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {language === 'ar' ? 'ورش' : 'Warsh'}
            </button>
            <button
              type="button"
              onClick={() => onChangeRiwayah?.('hafs')}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: riwayah === 'hafs' ? 'var(--jawami-accent)' : 'transparent',
                color: riwayah === 'hafs' ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {language === 'ar' ? 'حفص' : 'Hafs'}
            </button>
          </div>

          {currentTarget > 1 && (
            <span
              className="text-[11px] font-bold px-2.5 py-1 rounded-full"
              style={{
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
                border: '1px solid var(--border-color)',
              }}
            >
              {currentTarget} {currentTarget === 1 ? t.reader.time : t.reader.times}
            </span>
          )}

          {subGroupLabel && (
            <span
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {subGroupLabel}
            </span>
          )}

          {showCounter && item.alt_count && (
            <button
              type="button"
              onClick={onSwitchTarget}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              <Repeat className="w-3 h-3" />
              <span>
                {currentTarget === item.count ? item.alt_count : item.count}
              </span>
            </button>
          )}

          {showCounter && (
            <button
              type="button"
              onClick={onResetItem}
              aria-label={t.reader.resetCounter}
              title={t.reader.resetCounter}
              className="p-1.5 rounded-full cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Bold Colored Arabic Verse Body (Jawami Style, Theme-Reactive) */}
      <div
        dir="rtl"
        className="py-2 sm:py-3 px-1"
        style={{
          fontSize: `${Math.max(settings.fontSize + 1, 22)}px`,
        }}
      >
        {renderColoredQuranText(displayText)}
      </div>

      {/* Non-Arabic Translation & Transliteration */}
      {language !== 'ar' && item.translations && (
        <div
          className="space-y-1.5 pt-2 border-t text-start"
          style={{ borderColor: 'var(--border-color)' }}
        >
          {settings.showTransliteration && item.transliteration && (
            <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
              {item.transliteration}
            </p>
          )}
          <p
            className="text-sm leading-relaxed whitespace-pre-line"
            style={{ color: 'var(--text-secondary)' }}
          >
            {item.translations?.[language] || item.translations?.en}
          </p>
        </div>
      )}

      {/* Optional Interactive Tap Counter */}
      {showCounter && (
        <div className="flex flex-col items-center gap-1.5 py-1">
          <CircularCounter
            current={currentCount}
            target={currentTarget}
            isCompleted={isCurrentDone}
            pulseKey={pulseKey}
          />
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {isCurrentDone ? t.reader.completed : t.reader.tapToCount}
          </span>
        </div>
      )}

      {/* Bottom Theme-Adaptive Evidence Box (Jawami Footer Style) */}
      {evidenceText && (
        <div
          className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg-evidence)',
            border: '1.5px solid var(--jawami-border)',
          }}
        >
          <p
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="text-xs sm:text-sm font-bold leading-relaxed flex-1 text-center"
            style={{ color: 'var(--text-primary)' }}
          >
            {evidenceText}
          </p>
          <div
            className="px-2 py-1.5 rounded-lg text-[10px] font-extrabold shrink-0"
            style={{
              backgroundColor: 'var(--jawami-accent)',
              color: '#FDE68A',
            }}
          >
            ذكـر
          </div>
        </div>
      )}
    </article>
  );
}
