import { PERIODIC_CARD_THEMES, getPeriodicCardTheme } from './cardThemes';
import periodicAdhkar from '../data/periodic_adhkar.json';

function getCapacitorPlatform() {
  if (typeof window === 'undefined') return 'web';
  const cap = window.Capacitor;
  if (cap?.getPlatform) return cap.getPlatform();
  return 'web';
}

function getNativeOverlayPlugin() {
  if (typeof window === 'undefined') return null;
  return window.Capacitor?.Plugins?.DhikrOverlay || null;
}

export function isNativeAndroid() {
  return getCapacitorPlatform() === 'android';
}

export function isNativeIOS() {
  return getCapacitorPlatform() === 'ios';
}

export function supportsDocumentPiP() {
  return (
    typeof window !== 'undefined' &&
    'documentPictureInPicture' in window &&
    typeof window.documentPictureInPicture?.requestWindow === 'function'
  );
}

export async function checkOverlayPermissionsStatus() {
  const native = getNativeOverlayPlugin();
  if (native) {
    try {
      const res = await native.checkPermissions();
      return {
        platform: getCapacitorPlatform(),
        notifications: res.notifications ? 'granted' : 'prompt',
        overlay: res.overlay ? 'granted' : 'prompt',
        batteryIgnored: res.batteryIgnored !== false,
        overlaySupported: true,
      };
    } catch {
      // Fallback below
    }
  }

  const notif =
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported';

  return {
    platform: getCapacitorPlatform(),
    notifications: notif,
    overlay: supportsDocumentPiP() ? 'supported' : 'notification-banner',
    overlaySupported: supportsDocumentPiP(),
  };
}

export async function requestSystemOverlayPermission() {
  const native = getNativeOverlayPlugin();
  if (native) {
    try {
      await native.requestOverlayPermission();
      return await checkOverlayPermissionsStatus();
    } catch {
      return await checkOverlayPermissionsStatus();
    }
  }
  return await checkOverlayPermissionsStatus();
}

export async function requestSystemNotificationPermission() {
  const native = getNativeOverlayPlugin();
  if (native) {
    try {
      await native.requestNotificationPermission();
      return await checkOverlayPermissionsStatus();
    } catch {
      // Fallback
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      await Notification.requestPermission();
    } catch {
      // Ignore permission rejection
    }
  }
  return await checkOverlayPermissionsStatus();
}

export async function requestBatteryOptimizationExemption() {
  const native = getNativeOverlayPlugin();
  if (native?.requestBatteryOptimizationExemption) {
    try {
      await native.requestBatteryOptimizationExemption();
    } catch {
      // Ignore
    }
  }
  return await checkOverlayPermissionsStatus();
}

export async function openAutoStartSettings() {
  const native = getNativeOverlayPlugin();
  if (native?.openAutoStartSettings) {
    try {
      await native.openAutoStartSettings();
    } catch {
      // Ignore
    }
  }
}

export function triggerNativeNotificationNow(title, body) {
  const native = getNativeOverlayPlugin();
  if (!native?.showNotificationNow) return false;
  native.showNotificationNow({ title, body }).catch(() => {});
  return true;
}

export async function syncNativeOverlayConfig(settings, t) {
  const native = getNativeOverlayPlugin();
  if (!native) return;
  try {
    const schedules = settings.dailySchedules || {};
    const scheduleList = [
      {
        key: 'morning',
        enabled: Boolean(schedules.morning?.enabled),
        time: schedules.morning?.time || '06:00',
        title: t?.sections?.morning?.title || 'أذكار الصباح',
        body: t?.settingsModal?.morningReminderBody || 'حان وقت قراءة أذكار الصباح.',
      },
      {
        key: 'duha10',
        enabled: Boolean(schedules.duha10?.enabled),
        time: schedules.duha10?.time || '10:00',
        title: t?.settingsModal?.duha10Time || 'صلاة الضحى',
        body: t?.settingsModal?.duhaReminderBody || 'لا تنسَ صلاة الضحى — صلاة الأوابين.',
      },
      {
        key: 'dailyWird',
        enabled: Boolean(schedules.dailyWird?.enabled),
        time: schedules.dailyWird?.time || '14:00',
        title: t?.settingsModal?.dailyWirdTime || 'الورد اليومي من القرآن',
        body: t?.settingsModal?.dailyWirdReminderBody || 'تذكير بقراءة وردك اليومي من القرآن الكريم.',
      },
      {
        key: 'evening',
        enabled: Boolean(schedules.evening?.enabled),
        time: schedules.evening?.time || '17:30',
        title: t?.sections?.evening?.title || 'أذكار المساء',
        body: t?.settingsModal?.eveningReminderBody || 'حان وقت قراءة أذكار المساء.',
      },
      {
        key: 'sleep',
        enabled: Boolean(schedules.sleep?.enabled),
        time: schedules.sleep?.time || '22:00',
        title: t?.sections?.sleep?.title || 'أذكار النوم',
        body: t?.settingsModal?.sleepReminderBody || 'حان وقت قراءة أذكار النوم.',
      },
    ];

    await native.configureService({
      enabled: Boolean(settings.floatingOverlayEnabled !== false && settings.periodicInterval > 0),
      intervalMinutes: settings.periodicInterval ?? 30,
      themeKey: settings.periodicCardTheme || 'classic',
      language: settings.language || 'ar',
      autoSeasonalTimes: settings.autoSeasonalTimes !== false,
      quietHoursEnabled: Boolean(settings.quietHoursEnabled),
      quietStart: settings.quietStart || '23:00',
      quietEnd: settings.quietEnd || '05:00',
      adhkarJson: JSON.stringify(periodicAdhkar),
      schedulesJson: JSON.stringify(scheduleList),
    });
  } catch {
    // Native plugin may be unavailable on web
  }
}

export async function showFloatingPiPCard(dhikr, language, themeKey, t) {
  if (!supportsDocumentPiP()) return false;
  const theme = getPeriodicCardTheme(themeKey);

  try {
    const existing = window.documentPictureInPicture.window;
    if (existing && !existing.closed) {
      existing.close();
    }
    const pipWin = await window.documentPictureInPicture.requestWindow({
      width: 390,
      height: 230,
    });
    const doc = pipWin.document;
    doc.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    doc.body.style.margin = '0';
    doc.body.style.padding = '12px';
    doc.body.style.minHeight = '100vh';
    doc.body.style.boxSizing = 'border-box';
    doc.body.style.background = theme.background;
    doc.body.style.color = theme.textColor;
    doc.body.style.fontFamily = "'Cairo', system-ui, sans-serif";
    doc.body.style.display = 'flex';
    doc.body.style.flexDirection = 'column';
    doc.body.style.justifyContent = 'center';
    doc.body.style.alignItems = 'center';
    doc.body.style.gap = '6px';
    doc.body.style.border = `2px solid ${theme.borderColor}`;

    const badge = doc.createElement('div');
    badge.textContent = t?.dhikrOfMoment || 'ذكر متجدد';
    badge.style.fontSize = '12px';
    badge.style.fontWeight = '700';
    badge.style.color = theme.accentColor;

    const arabic = doc.createElement('p');
    arabic.dir = 'rtl';
    arabic.textContent = dhikr.arabic_text;
    arabic.style.fontSize = '19px';
    arabic.style.lineHeight = '1.75';
    arabic.style.textAlign = 'center';
    arabic.style.margin = '6px 0';
    arabic.style.fontWeight = '700';

    doc.body.appendChild(badge);
    doc.body.appendChild(arabic);

    if (language !== 'ar' && dhikr.translations?.[language]) {
      const tr = doc.createElement('p');
      tr.textContent = dhikr.translations[language];
      tr.style.fontSize = '12px';
      tr.style.color = theme.subtextColor;
      tr.style.textAlign = 'center';
      tr.style.margin = '0';
      doc.body.appendChild(tr);
    }

    return true;
  } catch {
    return false;
  }
}

export async function triggerNativeOverlayNow() {
  const native = getNativeOverlayPlugin();
  if (!native) return false;
  try {
    await native.showOverlayNow();
    return true;
  } catch {
    return false;
  }
}

export async function showNativeCornerReminder(sectionKey, title, body) {
  const native = getNativeOverlayPlugin();
  if (!native?.showCornerReminder) return false;
  try {
    await native.showCornerReminder({ sectionKey, title, body });
    return true;
  } catch {
    return false;
  }
}

export async function dismissNativeCornerReminder() {
  const native = getNativeOverlayPlugin();
  if (!native?.dismissCornerReminder) return false;
  try {
    await native.dismissCornerReminder();
    return true;
  } catch {
    return false;
  }
}

export { PERIODIC_CARD_THEMES };
