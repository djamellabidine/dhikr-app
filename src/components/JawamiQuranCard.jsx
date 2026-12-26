import React from 'react';
import { Repeat, RotateCcw } from 'lucide-react';
import CircularCounter from './CircularCounter';

const JAWAMI_PALETTE = ['#111827', '#B91C1C', '#0F1F8A', '#0F682A'];

function renderColoredQuranText(text) {
  if (!text) return null;
  const lines = text.split('\n');

  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    // Pre-verse headers like "سورة الإخلاص" or "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ" or Ta'awwudh
    if (
      trimmed.startsWith('أَعُوذُ بِاللَّهِ') ||
      trimmed.startsWith('بِسْمِ اللَّهِ') ||
      trimmed.startsWith('سورة ')
    ) {
      return (
        <div
          key={`line-${lineIdx}`}
          className="text-center font-arabic-script font-bold mb-2"
          style={{
            color: trimmed.startsWith('سورة ')
              ? '#8B0000'
              : trimmed.startsWith('بِسْمِ')
              ? '#0F682A'
              : '#0F1F8A',
            fontSize: '0.82em',
          }}
        >
          {trimmed}
        </div>
      );
    }

    const words = trimmed.split(' ');
    // Color rhythmic 2-word/3-word phrase groups smoothly using the Jawami PDF palette
    const groups = [];
    let current = [];
    let colorIndex = 0;

    for (let i = 0; i < words.length; i += 1) {
      const w = words[i];
      if (w === '۝' || w === 'ۚ' || w === 'ۖ' || w === 'ۗ') {
        if (current.length > 0) {
          groups.push({
            text: current.join(' '),
            color: JAWAMI_PALETTE[colorIndex % JAWAMI_PALETTE.length],
          });
          current = [];
          colorIndex += 1;
        }
        groups.push({ text: w, color: '#0F1F8A', isSymbol: true });
        continue;
      }

      current.push(w);
      if (current.length >= 3) {
        groups.push({
          text: current.join(' '),
          color: JAWAMI_PALETTE[colorIndex % JAWAMI_PALETTE.length],
        });
        current = [];
        colorIndex += 1;
      }
    }
    if (current.length > 0) {
      groups.push({
        text: current.join(' '),
        color: JAWAMI_PALETTE[colorIndex % JAWAMI_PALETTE.length],
      });
    }

    return (
      <div
        key={`line-${lineIdx}`}
        className="text-center font-arabic-script font-bold leading-[2.1] break-words"
      >
        {groups.map((grp, idx) => (
          <React.Fragment key={`g-${lineIdx}-${idx}`}>
            {idx > 0 ? ' ' : null}
            <span style={{ color: grp.color }}>{grp.text}</span>
          </React.Fragment>
        ))}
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
  // Interactive counter props (optional — present in DhikrReader, omitted in OtherAdhkarView)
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
      className={`rounded-3xl p-4 sm:p-6 shadow-md flex flex-col gap-4 transition-transform ${
        showCounter ? 'select-none cursor-pointer active:scale-[0.992]' : ''
      }`}
      style={{
        backgroundColor: '#FFFFFF',
        color: '#111827',
        border: isCurrentDone ? '2.5px solid #C5A059' : '2px solid #991B1B',
      }}
    >
      {/* Top Jawami PDF-Style Header Bar + Number Circle + Riwayah Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Crimson Pill & Circle Badge */}
        <div className="inline-flex items-center">
          <div
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center font-extrabold text-sm sm:text-base shrink-0 z-10 shadow-xs"
            style={{
              backgroundColor: '#DCEFF4',
              border: '2.5px solid #991B1B',
              color: '#111827',
            }}
          >
            {indexNumber}
          </div>
          <div
            className="px-4 py-1.5 rounded-full font-bold text-xs sm:text-sm text-white -ms-3 ps-5 shadow-xs"
            style={{ backgroundColor: '#8B0000' }}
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
              backgroundColor: '#F3F4F6',
              border: '1px solid #E5E7EB',
            }}
          >
            <button
              type="button"
              onClick={() => onChangeRiwayah?.('warsh')}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: riwayah === 'warsh' ? '#8B0000' : 'transparent',
                color: riwayah === 'warsh' ? '#FFFFFF' : '#374151',
              }}
            >
              {language === 'ar' ? 'ورش' : 'Warsh'}
            </button>
            <button
              type="button"
              onClick={() => onChangeRiwayah?.('hafs')}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: riwayah === 'hafs' ? '#8B0000' : 'transparent',
                color: riwayah === 'hafs' ? '#FFFFFF' : '#374151',
              }}
            >
              {language === 'ar' ? 'حفص' : 'Hafs'}
            </button>
          </div>

          {currentTarget > 1 && (
            <span
              className="text-[11px] font-bold px-2.5 py-1 rounded-full"
              style={{
                backgroundColor: '#FEF2F2',
                color: '#991B1B',
                border: '1px solid #FECACA',
              }}
            >
              {currentTarget} {currentTarget === 1 ? t.reader.time : t.reader.times}
            </span>
          )}

          {subGroupLabel && (
            <span
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
              style={{ backgroundColor: '#F3F4F6', color: '#4B5563' }}
            >
              {subGroupLabel}
            </span>
          )}

          {showCounter && item.alt_count && (
            <button
              type="button"
              onClick={onSwitchTarget}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full cursor-pointer"
              style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}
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
              style={{ backgroundColor: '#F3F4F6', color: '#6B7280' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Bold Colored Arabic Verse Body (Jawami PDF Style) */}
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
      {language !== 'ar' && (
        <div className="space-y-1.5 pt-2 border-t border-slate-200 text-start">
          {settings.showTransliteration && item.transliteration && (
            <p className="text-xs italic text-slate-600">{item.transliteration}</p>
          )}
          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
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
          <span className="text-xs font-medium text-slate-500">
            {isCurrentDone ? t.reader.completed : t.reader.tapToCount}
          </span>
        </div>
      )}

      {/* Bottom Crimson Rounded Evidence Box (Jawami PDF Footer Style) */}
      {evidenceText && (
        <div
          className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
          style={{
            backgroundColor: '#FFFFFF',
            border: '2px solid #991B1B',
          }}
        >
          <p
            dir={language === 'ar' ? 'rtl' : 'ltr'}
            className="text-xs sm:text-sm font-bold leading-relaxed flex-1 text-center"
            style={{ color: '#111827' }}
          >
            {evidenceText}
          </p>
          <div
            className="px-2 py-1.5 rounded-lg text-[10px] font-extrabold shrink-0"
            style={{
              backgroundColor: '#8B0000',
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
