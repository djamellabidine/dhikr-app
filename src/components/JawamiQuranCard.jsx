import React from 'react';
import { BookOpen, Hand, Repeat } from 'lucide-react';
import GoldenNumberBadge from './GoldenNumberBadge';

function toArabicDigits(num) {
  return String(num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
}

function AyahEndOrnament({ number }) {
  const displayNum = toArabicDigits(number);
  const isThreeDigits = displayNum.length >= 3;
  return (
    <span
      className="inline-flex items-center justify-center relative w-[1.45em] h-[1.45em] mx-1 align-middle select-none"
      aria-label={`آية ${displayNum}`}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <circle
          cx="18"
          cy="18"
          r="13.5"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.78"
        />
        <circle
          cx="18"
          cy="18"
          r="10.2"
          stroke="currentColor"
          strokeWidth="0.9"
          opacity="0.48"
        />
        <path
          d="M18 1.5 L20.4 5 L15.6 5 Z M18 34.5 L20.4 31 L15.6 31 Z M1.5 18 L5 20.4 L5 15.6 Z M34.5 18 L31 20.4 L31 15.6 Z"
          fill="currentColor"
          opacity="0.78"
        />
      </svg>
      <span
        className={`relative z-10 font-arabic-script font-bold leading-none ${
          isThreeDigits ? 'text-[0.44em]' : 'text-[0.54em]'
        }`}
        style={{ color: 'var(--text-primary)' }}
      >
        {displayNum}
      </span>
    </span>
  );
}

function renderLineWithOrnaments(trimmed, lineIdx) {
  const parts = trimmed.split(/(\u06DD[٠-٩0-9]*)/g);
  let autoCounter = 0;

  return (
    <div
      key={`line-${lineIdx}`}
      dir="rtl"
      className="text-justify font-quran font-normal leading-[2.35] break-words"
      style={{
        color: 'var(--text-primary)',
        textAlignLast: 'center',
      }}
    >
      {parts.map((part, idx) => {
        if (part && part.startsWith('\u06DD')) {
          const explicit = part.slice(1).trim();
          autoCounter += 1;
          const ayahNum = explicit || autoCounter;
          return <AyahEndOrnament key={`orn-${lineIdx}-${idx}`} number={ayahNum} />;
        }
        return <React.Fragment key={`txt-${lineIdx}-${idx}`}>{part}</React.Fragment>;
      })}
    </div>
  );
}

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
          className="text-center font-quran font-normal mb-2"
          style={{
            color: 'var(--text-primary)',
            fontSize: '0.86em',
          }}
        >
          {trimmed}
        </div>
      );
    }

    return renderLineWithOrnaments(trimmed, lineIdx);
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
  tapHintText,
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
      role={onCardTap ? 'button' : undefined}
      tabIndex={onCardTap ? 0 : undefined}
      onClick={onCardTap || undefined}
      onKeyDown={
        onCardTap
          ? (e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onCardTap();
              }
            }
          : undefined
      }
      className={`rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col gap-4 transition-all ${
        onCardTap ? 'select-none cursor-pointer active:scale-[0.992]' : ''
      }`}
      style={{
        backgroundColor: 'var(--bg-card)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-color)',
      }}
    >
      {/* Top Header Bar + Golden Number Badge + Riwayah Toggle (matches regular Adhkar) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <GoldenNumberBadge number={indexNumber} size={34} />
          <span
            className="text-xs font-bold px-2.5 py-1 rounded-full"
            style={{
              backgroundColor: isCurrentDone
                ? 'var(--accent-gold-soft)'
                : 'var(--bg-subtle)',
              color: isCurrentDone ? 'var(--accent-gold)' : 'var(--text-secondary)',
            }}
          >
            {displayTitle}
          </span>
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
                backgroundColor: riwayah === 'warsh' ? 'var(--accent-primary)' : 'transparent',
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
                backgroundColor: riwayah === 'hafs' ? 'var(--accent-primary)' : 'transparent',
                color: riwayah === 'hafs' ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {language === 'ar' ? 'حفص' : 'Hafs'}
            </button>
          </div>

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

      {/* Prominent Repetition Count Below Verse Text */}
      <div className="flex flex-col items-center justify-center gap-2">
        <span
          className="inline-flex items-center justify-center text-base sm:text-lg font-extrabold px-5 py-2 rounded-full"
          style={{
            backgroundColor: 'var(--accent-gold-soft)',
            color: 'var(--accent-gold)',
            border: '1px solid var(--border-color)',
          }}
        >
          {currentTarget} {currentTarget === 1 ? t.reader.time : t.reader.times}
        </span>
        {item.count_note && (
          <span
            className="text-xs sm:text-sm font-bold text-center px-3.5 py-1.5 rounded-full leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
          >
            {item.count_note?.[language] || item.count_note?.ar}
          </span>
        )}
      </div>

      {/* Sunnah Finger Counting Hint (shown ONLY when repetition count >= 33) */}
      {showCounter && currentTarget >= 33 && (
        <div
          className="flex items-center justify-center gap-2 rounded-2xl px-3.5 py-2 text-center"
          style={{
            backgroundColor: 'var(--accent-gold-soft)',
            border: '1px solid var(--border-color)',
          }}
        >
          <Hand className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
          <span className="text-xs font-bold leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {language === 'en'
              ? 'Counting with your fingers is preferred following the Sunnah, as they will be questioned and made to speak.'
              : language === 'fr'
              ? 'Il est préférable de compter sur les doigts selon la Sunna, car ils seront interrogés et parleront.'
              : 'يُفضَّل استعمال أصابع اليد للعدّ اقتداءً بالسنة النبوية، فإنهنَّ مسؤولاتٌ مستنطقات'}
          </span>
        </div>
      )}

      {/* Small tap-to-advance / tap-to-finish reminder */}
      {showCounter && onCardTap && (tapHintText !== null) && (
        <div className="text-center">
          <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {tapHintText || t.reader.tapToNext}
          </span>
        </div>
      )}

      {/* Authentic Evidence Box — Exact same theme as regular Adhkar */}
      {evidenceText && (
        <div
          className="rounded-2xl p-3.5 sm:p-4 mt-1"
          style={{
            backgroundColor: 'var(--bg-evidence)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div className="flex items-center gap-1.5 mb-1">
            <BookOpen className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
            <span className="text-xs font-bold" style={{ color: 'var(--accent-gold)' }}>
              {t.reader.evidenceLabel}
            </span>
          </div>
          <p
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="text-xs sm:text-sm leading-relaxed"
            style={{ color: 'var(--text-muted)' }}
          >
            {evidenceText}
          </p>
        </div>
      )}
    </article>
  );
}
