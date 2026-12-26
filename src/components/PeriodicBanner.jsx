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
    <div className="fixed bottom-4 inset-x-4 z-[60] flex justify-center pointer-events-none">
      <div
        className="pointer-events-auto w-full max-w-md rounded-2xl p-4 shadow-2xl flex items-start gap-3 transition-all"
        style={{
          background: theme.background,
          border: `1.5px solid ${theme.borderColor}`,
          color: theme.textColor,
        }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          style={{
            backgroundColor: theme.chipBg,
            color: theme.accentColor,
          }}
        >
          <Bell className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-bold mb-1" style={{ color: theme.accentColor }}>
            {reminder.label || t.periodicBanner.title}
          </div>
          <p
            dir="rtl"
            className="font-arabic-script text-base leading-relaxed text-right"
            style={{ color: theme.textColor }}
          >
            {reminder.arabic_text}
          </p>
          {language !== 'ar' && reminder.translations?.[language] && (
            <p className="text-xs mt-1 leading-relaxed" style={{ color: theme.subtextColor }}>
              {reminder.translations[language]}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.periodicBanner.dismiss}
          className="p-1.5 rounded-lg shrink-0 cursor-pointer"
          style={{
            backgroundColor: theme.buttonBg,
            color: theme.subtextColor,
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
