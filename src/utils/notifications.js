import periodicAdhkar from '../data/periodic_adhkar.json';
import { getFiredRemindersToday, markReminderFiredToday } from './storage';

function parseHHMM(timeStr) {
  const [h, m] = (timeStr || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isWithinQuietHours(now, quietEnabled, startStr, endStr) {
  if (!quietEnabled) return false;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = parseHHMM(startStr);
  const endMinutes = parseHHMM(endStr);

  if (startMinutes === endMinutes) return false;
  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }
  // Overnight window (e.g., 23:00 to 05:00)
  return currentMinutes >= startMinutes || currentMinutes < endMinutes;
}

export function getRandomPeriodicDhikr(excludeId = null) {
  const pool = excludeId
    ? periodicAdhkar.filter((item) => item.id !== excludeId)
    : periodicAdhkar;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index] || periodicAdhkar[0];
}

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function dispatchLocalNotification(title, body) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: '/logo.jpg',
      badge: '/logo.jpg',
      tag: 'dhikr-reminder',
    });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) =>
          reg.showNotification(title, {
            body,
            icon: '/logo.jpg',
            badge: '/logo.jpg',
            tag: 'dhikr-reminder',
          })
        )
        .catch(() => {});
    }
  }
}

export function checkDueDailyReminders(settings, t) {
  const now = new Date();
  if (
    isWithinQuietHours(
      now,
      settings.quietHoursEnabled,
      settings.quietStart,
      settings.quietEnd
    )
  ) {
    return null;
  }

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentHHMM = `${hh}:${mm}`;
  const fired = getFiredRemindersToday();

  const entries = [
    { key: 'morning', title: t.sections.morning.title },
    { key: 'evening', title: t.sections.evening.title },
    { key: 'sleep', title: t.sections.sleep.title },
    { key: 'mulk', title: t.sections.mulk.title },
  ];

  for (const entry of entries) {
    const schedule = settings.dailySchedules?.[entry.key];
    if (!schedule?.enabled) continue;
    if (schedule.time === currentHHMM && !fired.keys.includes(entry.key)) {
      markReminderFiredToday(entry.key);
      return entry;
    }
  }
  return null;
}
