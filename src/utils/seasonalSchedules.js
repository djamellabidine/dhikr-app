/**
 * Seasonal daily reminder times (automatic by calendar date):
 * 1. Nov 15 – Jan 31: 06:40, 08:20, 16:00, 18:30, 22:00
 * 2. Feb 1  – Mar 14: 06:25, 08:10, 16:30, 19:10, 22:15
 * 3. Mar 15 – Apr 30: 05:45, 07:20, 16:45, 19:50, 22:30
 * 4. May 1  – Aug 14: 04:40, 06:25, 17:00, 20:30, 22:45
 * 5. Aug 15 – Sep 30: 05:25, 07:05, 16:50, 20:00, 22:30
 * 6. Oct 1  – Nov 14: 06:05, 07:45, 16:15, 18:50, 22:15
 */
export function getSeasonalTimesForDate(date = new Date()) {
  const month = date.getMonth() + 1; // 1..12
  const day = date.getDate(); // 1..31

  if ((month === 11 && day >= 15) || month === 12 || month === 1) {
    return {
      morning: '06:40',
      duha10: '08:20',
      evening: '16:00',
      dailyWird: '18:30',
      sleep: '22:00',
    };
  }

  if (month === 2 || (month === 3 && day <= 14)) {
    return {
      morning: '06:25',
      duha10: '08:10',
      evening: '16:30',
      dailyWird: '19:10',
      sleep: '22:15',
    };
  }

  if ((month === 3 && day >= 15) || month === 4) {
    return {
      morning: '05:45',
      duha10: '07:20',
      evening: '16:45',
      dailyWird: '19:50',
      sleep: '22:30',
    };
  }

  if ((month >= 5 && month <= 7) || (month === 8 && day <= 14)) {
    return {
      morning: '04:40',
      duha10: '06:25',
      evening: '17:00',
      dailyWird: '20:30',
      sleep: '22:45',
    };
  }

  if ((month === 8 && day >= 15) || month === 9) {
    return {
      morning: '05:25',
      duha10: '07:05',
      evening: '16:50',
      dailyWird: '20:00',
      sleep: '22:30',
    };
  }

  // Oct 1 – Nov 14
  return {
    morning: '06:05',
    duha10: '07:45',
    evening: '16:15',
    dailyWird: '18:50',
    sleep: '22:15',
  };
}

export function buildSeasonalDailySchedules(existingSchedules = {}, date = new Date()) {
  const times = getSeasonalTimesForDate(date);
  return {
    morning: { enabled: existingSchedules.morning?.enabled ?? true, time: times.morning },
    duha10: { enabled: existingSchedules.duha10?.enabled ?? true, time: times.duha10 },
    dailyWird: { enabled: existingSchedules.dailyWird?.enabled ?? true, time: times.dailyWird },
    evening: { enabled: existingSchedules.evening?.enabled ?? true, time: times.evening },
    sleep: { enabled: existingSchedules.sleep?.enabled ?? true, time: times.sleep },
  };
}

export function hhmmToMinutes(timeStr) {
  const [h, m] = (timeStr || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
