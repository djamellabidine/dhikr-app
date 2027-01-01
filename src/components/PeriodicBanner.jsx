import React, { useCallback, useEffect, useRef } from 'react';
import { getPeriodicCardTheme } from '../utils/cardThemes';

export default function PeriodicBanner({
  reminder,
  language,
  cardThemeKey = 'classic',
  t,
  onDismiss,
}) {
  const touchStartXRef = useRef(null);

  const triggerDismiss = useCallback(() => {
    onDismiss();
  }, [onDismiss]);

  useEffect(() => {
    if (!reminder) return;
    const autoTimer = setTimeout(() => {
      onDismiss();
    }, 6000);
    return () => {
      clearTimeout(autoTimer);
    };
  }, [reminder, onDismiss]);

  if (!reminder) return null;

  const theme = getPeriodicCardTheme(cardThemeKey);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const dx = Math.abs(e.changedTouches[0].clientX - touchStartXRef.current);
    touchStartXRef.current = null;
    if (dx > 36) {
      triggerDismiss();
    }
  };

  return (
    <div className="fixed bottom-4 right-3 sm:right-5 z-[60] max-w-[88vw] sm:max-w-sm pointer-events-none">
      <div
        role="button"
        tabIndex={0}
        onClick={triggerDismiss}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerDismiss();
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        aria-label={t.periodicBanner.dismiss}
        className="pointer-events-auto cursor-pointer select-none outline-none rounded-2xl px-4 pt-2 pb-1.5 flex flex-col items-center justify-center text-center floating-card-enter"
        style={{
          background: theme.background,
          border: `2px solid ${theme.borderColor}`,
          color: theme.textColor,
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.14)',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <p
          dir="rtl"
          className="font-arabic-script font-bold text-base sm:text-lg leading-relaxed text-center w-full"
          style={{ color: theme.textColor }}
        >
          {reminder.arabic_text}
        </p>
        {language !== 'ar' && reminder.translations?.[language] && (
          <p
            className="text-xs mt-1 leading-relaxed text-center"
            style={{ color: theme.subtextColor }}
          >
            {reminder.translations[language]}
          </p>
        )}
      </div>
    </div>
  );
}
