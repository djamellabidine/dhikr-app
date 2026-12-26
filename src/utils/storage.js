const STORAGE_KEYS = {
  SETTINGS: 'dhikr_app_settings_v1',
  PROGRESS: 'dhikr_app_progress_v1',
  POSITIONS: 'dhikr_app_positions_v1',
  FIRED_REMINDERS: 'dhikr_app_fired_reminders_v1',
};

export function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DEFAULT_SETTINGS = {
  language: 'ar',
  themeMode: 'system', // 'light' | 'dark' | 'system'
  periodicCardTheme: 'classic', // 'classic' | 'emerald' | 'midnight' | 'ivory' | 'obsidian'
  floatingOverlayEnabled: true,
  permissionsCompleted: false,
  fontSize: 22,
  hapticsEnabled: true,
  showTransliteration: true,
  showSurahTranslation: true,
  periodicInterval: 60, // 0 | 15 | 30 | 60 | 120
  quietHoursEnabled: true,
  quietStart: '23:00',
  quietEnd: '05:00',
  dailySchedules: {
    morning: { enabled: true, time: '06:00' },
    duha10: { enabled: true, time: '10:00' },
    duha11: { enabled: true, time: '11:00' },
    dailyWird: { enabled: true, time: '14:00' },
    evening: { enabled: true, time: '17:30' },
    mulk: { enabled: true, time: '21:30' },
    sleep: { enabled: true, time: '22:00' },
  },
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      dailySchedules: {
        ...DEFAULT_SETTINGS.dailySchedules,
        ...(parsed.dailySchedules || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadDailyProgress() {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (!raw) return { date: today, counts: {}, customTargets: {}, mulkRead: false };
    const parsed = JSON.parse(raw);
    if (parsed.date !== today) {
      return { date: today, counts: {}, customTargets: {}, mulkRead: false };
    }
    return {
      date: today,
      counts: parsed.counts || {},
      customTargets: parsed.customTargets || {},
      mulkRead: Boolean(parsed.mulkRead),
    };
  } catch {
    return { date: today, counts: {}, customTargets: {}, mulkRead: false };
  }
}

export function saveDailyProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastPositions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.POSITIONS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLastPositions(positions) {
  try {
    localStorage.setItem(STORAGE_KEYS.POSITIONS, JSON.stringify(positions));
  } catch {
    // Ignore storage quota errors
  }
}

export function getFiredRemindersToday() {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FIRED_REMINDERS);
    if (!raw) return { date: today, keys: [] };
    const parsed = JSON.parse(raw);
    if (parsed.date !== today) return { date: today, keys: [] };
    return parsed;
  } catch {
    return { date: today, keys: [] };
  }
}

export function markReminderFiredToday(key) {
  const current = getFiredRemindersToday();
  if (!current.keys.includes(key)) {
    current.keys.push(key);
    try {
      localStorage.setItem(STORAGE_KEYS.FIRED_REMINDERS, JSON.stringify(current));
    } catch {
      // Ignore
    }
  }
}
