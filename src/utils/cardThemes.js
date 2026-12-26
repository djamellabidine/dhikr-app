export const PERIODIC_CARD_THEMES = {
  emerald: {
    id: 'emerald',
    labels: {
      ar: 'الزمردي الذهبي',
      en: 'Emerald Gold',
      fr: 'Émeraude Or',
    },
    background: 'linear-gradient(135deg, #0E3B33 0%, #07241F 100%)',
    solidBg: '#0E3B33',
    borderColor: '#D4AF6A',
    textColor: '#FAF7F0',
    subtextColor: '#CBE3DC',
    accentColor: '#E5C687',
    chipBg: 'rgba(212, 175, 106, 0.16)',
    buttonBg: 'rgba(255, 255, 255, 0.1)',
    swatch: '#0E3B33',
  },
  midnight: {
    id: 'midnight',
    labels: {
      ar: 'الأزرق الليلي',
      en: 'Midnight Navy',
      fr: 'Nuit Étoilée',
    },
    background: 'linear-gradient(135deg, #1B3B48 0%, #0E2233 100%)',
    solidBg: '#16313D',
    borderColor: '#C5A059',
    textColor: '#FFFFFF',
    subtextColor: '#CBD5E1',
    accentColor: '#E5C687',
    chipBg: 'rgba(197, 160, 89, 0.18)',
    buttonBg: 'rgba(255, 255, 255, 0.1)',
    swatch: '#1B3B48',
  },
  ivory: {
    id: 'ivory',
    labels: {
      ar: 'العاجي الدافئ',
      en: 'Warm Ivory',
      fr: 'Ivoire Doux',
    },
    background: 'linear-gradient(135deg, #FAF9F6 0%, #F1ECE1 100%)',
    solidBg: '#FAF9F6',
    borderColor: '#C5A059',
    textColor: '#1E293B',
    subtextColor: '#475569',
    accentColor: '#9A742B',
    chipBg: 'rgba(197, 160, 89, 0.16)',
    buttonBg: 'rgba(14, 59, 51, 0.08)',
    swatch: '#F3EFE6',
  },
  obsidian: {
    id: 'obsidian',
    labels: {
      ar: 'الأسود الفاخر',
      en: 'Obsidian Gold',
      fr: 'Obsidienne',
    },
    background: 'linear-gradient(135deg, #111827 0%, #090D16 100%)',
    solidBg: '#111827',
    borderColor: '#D4AF6A',
    textColor: '#F8FAFC',
    subtextColor: '#94A3B8',
    accentColor: '#D4AF6A',
    chipBg: 'rgba(212, 175, 106, 0.15)',
    buttonBg: 'rgba(255, 255, 255, 0.08)',
    swatch: '#111827',
  },
};

export function getPeriodicCardTheme(themeKey) {
  return PERIODIC_CARD_THEMES[themeKey] || PERIODIC_CARD_THEMES.emerald;
}
