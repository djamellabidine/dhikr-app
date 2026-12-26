import React from 'react';
import { Bell, X } from 'lucide-react';
import { getPeriodicCardTheme } from '../utils/cardThemes';

export default function PeriodicBanner({
  reminder,
  language,
  cardThemeKey = 'emerald',
  t,
  onDismiss,
}) {
  if (!reminder) return null;

  const theme = getPeriodicCardTheme(cardThemeKey);

  return (
    <div className="fixed bottom-5 inset-x-4 z-[60] flex justify-center pointer-events-none">
      {/* Mobile: Circular Notification Orb | Desktop (sm+): Rounded Card */}
      <div
        className="pointer-events-auto relative w-64 h-64 sm:w-full sm:max-w-md sm:h-auto rounded-full sm:rounded-2xl p-5 sm:p-4 shadow-2xl flex flex-col sm:flex-row items-center sm:items-start justify-center sm:justify-start text-center sm:text-start gap-2.5 sm:gap-3 transition-all"
        style={{
          background: theme.background,
          border: `2px solid ${theme.borderColor}`,
          color: theme.textColor,
          boxShadow: '0 18px 45px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div
          className="w-10 h-10 sm:w-9 sm:h-9 rounded-full sm:rounded-xl flex items-center justify-center shrink-0 sm:mt-0.5"
          style={{
            backgroundColor: theme.chipBg,
            color: theme.accentColor,
          }}
        >
          <Bell className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0 flex flex-col items-center sm:items-start justify-center">
          <div className="text-[11px] font-bold mb-1" style={{ color: theme.accentColor }}>
            {reminder.label || t.periodicBanner.title}
          </div>
          <p
            dir="rtl"
            className="font-arabic-script text-sm sm:text-base leading-relaxed text-center sm:text-right line-clamp-4 sm:line-clamp-none px-1 sm:px-0"
            style={{ color: theme.textColor }}
          >
            {reminder.arabic_text}
          </p>
          {language !== 'ar' && reminder.translations?.[language] && (
            <p className="text-[11px] sm:text-xs mt-1 leading-relaxed line-clamp-2 sm:line-clamp-none" style={{ color: theme.subtextColor }}>
              {reminder.translations[language]}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.periodicBanner.dismiss}
          className="w-7 h-7 sm:w-auto sm:h-auto p-1.5 rounded-full sm:rounded-lg shrink-0 cursor-pointer flex items-center justify-center"
          style={{
            backgroundColor: theme.buttonBg,
            color: theme.subtextColor,
          }}
        >
          <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>
    </div>
  );
}
