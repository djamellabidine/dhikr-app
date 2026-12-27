import { buildSeasonalDailySchedules } from './seasonalSchedules';

const STORAGE_KEYS = {
  SETTINGS: 'dhikr_app_settings_v1',
  PROGRESS: 'dhikr_app_progress_v1',
  POSITIONS: 'dhikr_app_positions_v1',
  FIRED_REMINDERS: 'dhikr_app_fired_reminders_v1',
  DISMISSED_CORNER: 'dhikr_app_dismissed_corner_v1',
};

export function loadDismissedCornerReminders() {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DISMISSED_CORNER);
    if (!raw) return { date: today, keys: [] };
    const parsed = JSON.parse(raw);
    if (parsed.date !== today) return { date: today, keys: [] };
    return { date: today, keys: Array.isArray(parsed.keys) ? parsed.keys : [] };
  } catch {
    return { date: today, keys: [] };
  }
}

export function dismissCornerReminderToday(key) {
  const data = loadDismissedCornerReminders();
  if (!data.keys.includes(key)) {
    data.keys.push(key);
    try {
      localStorage.setItem(STORAGE_KEYS.DISMISSED_CORNER, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }
  return data.keys;
}

export function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DEFAULT_SETTINGS = {
  language: 'ar',
  themeMode: 'light', // 'light' | 'dark' | 'system'
  themeDefaultAppliedV2: true,
  autoSeasonalTimes: true,
  periodicCardTheme: 'classic', // 'classic' | 'emerald' | 'midnight' | 'ivory' | 'obsidian'
  quranRiwayah: 'hafs', // 'hafs' (surahquran.com) | 'warsh'
  quranRiwayahDefaultHafsV1: true,
  floatingOverlayEnabled: true,
  permissionsCompleted: false,
  fontSize: 26,
  fontSizeDefault26V1: true,
  hapticsEnabled: false,
  showTransliteration: true,
  showSurahTranslation: true,
  periodicInterval: 30, // 0 | 15 | 30 | 60 | 120
  periodicDefault30V1: true,
  quietHoursEnabled: true,
  quietStart: '23:00',
  quietEnd: '05:00',
  dailySchedules: buildSeasonalDailySchedules(),
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const shouldForceLightDefault = !parsed.themeDefaultAppliedV2;
    const autoSeasonal = parsed.autoSeasonalTimes !== false;
    const mergedSchedules = autoSeasonal
      ? buildSeasonalDailySchedules(parsed.dailySchedules || {})
      : {
          ...DEFAULT_SETTINGS.dailySchedules,
          ...(parsed.dailySchedules || {}),
        };
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      themeMode: shouldForceLightDefault ? 'light' : (parsed.themeMode || 'light'),
      themeDefaultAppliedV2: true,
      quranRiwayah: !parsed.quranRiwayahDefaultHafsV1 ? 'hafs' : (parsed.quranRiwayah || 'hafs'),
      quranRiwayahDefaultHafsV1: true,
      fontSize:
        !parsed.fontSizeDefault26V1 &&
        (parsed.fontSize === undefined || parsed.fontSize === 22 || parsed.fontSize === 28)
          ? 26
          : (parsed.fontSize ?? 26),
      fontSizeDefault26V1: true,
      periodicInterval: !parsed.periodicDefault30V1 && (parsed.periodicInterval === undefined || parsed.periodicInterval === 60) ? 30 : (parsed.periodicInterval ?? 30),
      periodicDefault30V1: true,
      autoSeasonalTimes: autoSeasonal,
      dailySchedules: mergedSchedules,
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

export function clearReminderStateForKey(key) {
  try {
    const fired = getFiredRemindersToday();
    if (fired.keys.includes(key)) {
      fired.keys = fired.keys.filter((k) => k !== key);
      localStorage.setItem(STORAGE_KEYS.FIRED_REMINDERS, JSON.stringify(fired));
    }
    const dismissed = loadDismissedCornerReminders();
    if (dismissed.keys.includes(key)) {
      dismissed.keys = dismissed.keys.filter((k) => k !== key);
      localStorage.setItem(STORAGE_KEYS.DISMISSED_CORNER, JSON.stringify(dismissed));
    }
  } catch {
    // Ignore
  }
}
