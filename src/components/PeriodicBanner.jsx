import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getPeriodicCardTheme } from '../utils/cardThemes';

export default function PeriodicBanner({
  reminder,
  language,
  cardThemeKey = 'classic',
  t,
  onDismiss,
}) {
  const [isExiting, setIsExiting] = useState(false);
  const touchStartXRef = useRef(null);
  const dismissTimerRef = useRef(null);

  const triggerDismiss = useCallback(() => {
    setIsExiting(true);
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    dismissTimerRef.current = setTimeout(() => {
      setIsExiting(false);
      onDismiss();
    }, 260);
  }, [onDismiss]);

  useEffect(() => {
    if (!reminder) return;
    const autoTimer = setTimeout(() => {
      triggerDismiss();
    }, 6000);
    return () => {
      clearTimeout(autoTimer);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [reminder, triggerDismiss]);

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
    <div className="fixed top-20 right-3 sm:right-5 z-[60] max-w-[88vw] sm:max-w-sm pointer-events-none">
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
        className={`pointer-events-auto cursor-pointer select-none rounded-2xl px-4 py-3 flex items-center gap-3 transition-all duration-250 ${
          isExiting ? 'opacity-0 translate-x-6' : 'floating-card-enter'
        }`}
        style={{
          background: theme.background,
          border: `2px solid ${theme.borderColor}`,
          color: theme.textColor,
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.14)',
        }}
      >
        <img
          src="/logo.jpg?v=2"
          alt={t.appName}
          className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-xs"
          style={{ border: `1.5px solid ${theme.borderColor}` }}
        />
        <div className="min-w-0 flex-1">
          <p
            dir="rtl"
            className="font-arabic-script font-bold text-base sm:text-lg leading-relaxed text-right"
            style={{ color: theme.textColor }}
          >
            {reminder.arabic_text}
          </p>
          {language !== 'ar' && reminder.translations?.[language] && (
            <p
              className="text-xs mt-1 leading-relaxed text-right"
              style={{ color: theme.subtextColor }}
            >
              {reminder.translations[language]}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
