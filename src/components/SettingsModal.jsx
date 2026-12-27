import React, { useState } from 'react';
import {
  X,
  Sun,
  Moon,
  Monitor,
  Bell,
  Volume2,
  Globe,
  RotateCcw,
  Check,
  Clock,
  Layers,
  Palette,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { PERIODIC_CARD_THEMES } from '../utils/cardThemes';
import { buildSeasonalDailySchedules } from '../utils/seasonalSchedules';
import {
  isNativeAndroid,
  openAutoStartSettings,
  requestBatteryOptimizationExemption,
  requestSystemOverlayPermission,
} from '../utils/overlayBridge';
import { clearReminderStateForKey } from '../utils/storage';
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '../utils/notifications';

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onResetAllProgress,
  onTriggerTestNotification,
  updateInfo,
  t,
}) {
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());
  const [resetDone, setResetDone] = useState(false);

  if (!isOpen) return null;

  const handleRequestNotif = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
  };

  const handleScheduleChange = (key, field, value) => {
    if (field === 'time') {
      clearReminderStateForKey(key);
    }
    onUpdateSettings({
      ...settings,
      autoSeasonalTimes: field === 'time' ? false : settings.autoSeasonalTimes,
      dailySchedules: {
        ...settings.dailySchedules,
        [key]: {
          ...settings.dailySchedules[key],
          [field]: value,
        },
      },
    });
  };

  const handleToggleAutoSeasonal = (checked) => {
    onUpdateSettings({
      ...settings,
      autoSeasonalTimes: checked,
      dailySchedules: checked
        ? buildSeasonalDailySchedules(settings.dailySchedules)
        : settings.dailySchedules,
    });
  };

  const intervals = [0, 15, 30, 60, 120];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-color)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between pb-4 mb-5 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg?v=2"
              alt={t.appName}
              className="w-9 h-9 rounded-xl object-cover shadow-xs"
            />
            <h2 className="text-lg font-bold">{t.settingsModal.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Language & Translation */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-gold)' }}>
              <Globe className="w-4 h-4" />
              <span>{t.settingsModal.languageSection}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = settings.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, language: lang.code })}
                    className="py-2.5 px-3 rounded-xl text-sm font-bold transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                      color: active ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
              <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {t.settingsModal.showTransliteration}
              </span>
              <input
                type="checkbox"
                checked={settings.showTransliteration}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, showTransliteration: e.target.checked })
                }
                className="w-4 h-4 accent-[#C5A059] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {t.settingsModal.showSurahTranslation}
              </span>
              <input
                type="checkbox"
                checked={settings.showSurahTranslation}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, showSurahTranslation: e.target.checked })
                }
                className="w-4 h-4 accent-[#C5A059] cursor-pointer"
              />
            </label>
          </section>

          {/* Appearance & Typography */}
          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-gold)' }}>
              <Sun className="w-4 h-4" />
              <span>{t.settingsModal.appearance}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'light', label: t.settingsModal.themeLight, Icon: Sun },
                { key: 'dark', label: t.settingsModal.themeDark, Icon: Moon },
                { key: 'system', label: t.settingsModal.themeSystem, Icon: Monitor },
              ].map(({ key, label, Icon }) => {
                const active = settings.themeMode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, themeMode: key })}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-sm font-bold cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                      color: active ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Font Size Slider */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-sm">
                <span style={{ color: 'var(--text-secondary)' }}>{t.settingsModal.fontSize}</span>
                <span className="font-bold tabular-nums" style={{ color: 'var(--accent-gold)' }}>
                  {settings.fontSize}px
                </span>
              </div>
              <input
                type="range"
                min={18}
                max={36}
                step={2}
                value={settings.fontSize}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, fontSize: Number(e.target.value) })
                }
                className="w-full accent-[#C5A059] cursor-pointer"
              />
              <div
                dir="rtl"
                className="rounded-xl p-3 text-center font-arabic-script"
                style={{
                  backgroundColor: 'var(--bg-evidence)',
                  fontSize: `${settings.fontSize}px`,
                }}
              >
                سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ
              </div>
            </div>

            {/* Haptics */}
            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span className="text-sm flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                <Volume2 className="w-4 h-4" />
                {t.settingsModal.haptics}
              </span>
              <input
                type="checkbox"
                checked={settings.hapticsEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, hapticsEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#C5A059] cursor-pointer"
              />
            </label>
          </section>

          {/* Periodic Dhikr & Scheduled Notifications */}
          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-gold)' }}>
              <Bell className="w-4 h-4" />
              <span>{t.settingsModal.notificationsSection}</span>
            </div>

            {/* Browser Permission Row */}
            <div
              className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--bg-evidence)' }}
            >
              <div className="text-xs">
                <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                  {t.settingsModal.browserNotifPermission}
                </div>
                <div style={{ color: 'var(--text-muted)' }}>
                  {notifPerm === 'granted'
                    ? t.settingsModal.notifGranted
                    : notifPerm === 'denied'
                    ? t.settingsModal.notifDenied
                    : t.settingsModal.notifDefault}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleRequestNotif}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                  >
                    {t.settingsModal.enableNotifBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTriggerTestNotification}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold)',
                  }}
                >
                  {t.settingsModal.testNotifBtn}
                </button>
                {isNativeAndroid() && (
                  <button
                    type="button"
                    onClick={() => requestSystemOverlayPermission()}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{t.settingsModal.overlayOpenBtn}</span>
                  </button>
                )}
                {isNativeAndroid() && (
                  <button
                    type="button"
                    onClick={() => requestBatteryOptimizationExemption()}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    style={{
                      backgroundColor: 'var(--accent-gold-soft)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    <span>العمل في الخلفية</span>
                  </button>
                )}
                {isNativeAndroid() && (
                  <button
                    type="button"
                    onClick={() => openAutoStartSettings()}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span>التشغيل التلقائي</span>
                  </button>
                )}
              </div>
            </div>

            {/* Floating & Periodic Card Theme Selector */}
            <div className="space-y-2">
              <div className="text-sm font-medium flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                <Palette className="w-4 h-4" style={{ color: 'var(--accent-gold)' }} />
                <span>{t.settingsModal.periodicCardTheme}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(PERIODIC_CARD_THEMES).map((themeObj) => {
                  const active = (settings.periodicCardTheme || 'classic') === themeObj.id;
                  return (
                    <button
                      key={themeObj.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, periodicCardTheme: themeObj.id })
                      }
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent-gold-soft)' : 'var(--bg-subtle)',
                        border: active
                          ? '1.5px solid var(--accent-gold)'
                          : '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-amber-400/70"
                        style={{ backgroundColor: themeObj.swatch }}
                      />
                      <span className="truncate">
                        {themeObj.labels[settings.language || 'ar'] || themeObj.labels.ar}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Floating Overlay Toggle */}
            <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span className="text-sm flex items-center gap-2 font-medium" style={{ color: 'var(--text-secondary)' }}>
                <Layers className="w-4 h-4" style={{ color: 'var(--accent-gold)' }} />
                {t.settingsModal.floatingOverlayToggle}
              </span>
              <input
                type="checkbox"
                checked={settings.floatingOverlayEnabled !== false}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    floatingOverlayEnabled: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-[#C5A059] cursor-pointer"
              />
            </label>

            {/* Periodic Interval */}
            <div className="space-y-2">
              <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                {t.settingsModal.periodicInterval}
              </div>
              <div className="flex flex-wrap gap-2">
                {intervals.map((mins) => {
                  const active = settings.periodicInterval === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, periodicInterval: mins })
                      }
                      className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                        color: active ? '#FFFFFF' : 'var(--text-primary)',
                      }}
                    >
                      {t.settingsModal.intervals[mins]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quiet Hours */}
            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-sm flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                  <Clock className="w-4 h-4" />
                  {t.settingsModal.quietHours}
                </span>
                <input
                  type="checkbox"
                  checked={settings.quietHoursEnabled}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, quietHoursEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#C5A059] cursor-pointer"
                />
              </label>

              {settings.quietHoursEnabled && (
                <div className="flex items-center gap-3 text-xs">
                  <label className="flex items-center gap-2">
                    <span style={{ color: 'var(--text-muted)' }}>{t.settingsModal.quietFrom}</span>
                    <input
                      type="time"
                      value={settings.quietStart}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, quietStart: e.target.value })
                      }
                      className="px-2 py-1 rounded-lg border text-xs"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span style={{ color: 'var(--text-muted)' }}>{t.settingsModal.quietTo}</span>
                    <input
                      type="time"
                      value={settings.quietEnd}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, quietEnd: e.target.value })
                      }
                      className="px-2 py-1 rounded-lg border text-xs"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Daily Schedules */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t.settingsModal.dailyReminders}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer" style={{ color: 'var(--accent-gold)' }}>
                  <input
                    type="checkbox"
                    checked={settings.autoSeasonalTimes !== false}
                    onChange={(e) => handleToggleAutoSeasonal(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#C5A059] cursor-pointer"
                  />
                  <span>توقيت موسمي تلقائي</span>
                </label>
              </div>
              <div className="space-y-2">
                {[
                  { key: 'morning', label: t.settingsModal.morningTime },
                  { key: 'duha10', label: t.settingsModal.duha10Time },
                  { key: 'dailyWird', label: t.settingsModal.dailyWirdTime },
                  { key: 'evening', label: t.settingsModal.eveningTime },
                  { key: 'sleep', label: t.settingsModal.sleepTime },
                ].map((item) => {
                  const sched = settings.dailySchedules[item.key] || {
                    enabled: true,
                    time: '10:00',
                  };
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                      style={{ backgroundColor: 'var(--bg-evidence)' }}
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer text-sm">
                        <input
                          type="checkbox"
                          checked={sched.enabled}
                          onChange={(e) =>
                            handleScheduleChange(item.key, 'enabled', e.target.checked)
                          }
                          className="w-4 h-4 accent-[#C5A059] cursor-pointer"
                        />
                        <span>{item.label}</span>
                      </label>
                      <input
                        type="time"
                        value={sched.time}
                        disabled={!sched.enabled}
                        onChange={(e) =>
                          handleScheduleChange(item.key, 'time', e.target.value)
                        }
                        className="px-2 py-1 rounded-lg border text-xs disabled:opacity-40"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* App Update Banner (when newer release is available) */}
          {updateInfo && (
            <section
              className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--accent-gold-soft)',
                border: '1px solid var(--accent-gold)',
              }}
            >
              <div className="text-xs">
                <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                  {t.settingsModal.appUpdateAvailable} • v{updateInfo.version}
                </div>
              </div>
              <a
                href={updateInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
              >
                {t.settingsModal.appUpdateBtn}
              </a>
            </section>
          )}

          {/* Reset Daily Progress */}
          <section className="pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <button
              type="button"
              onClick={() => {
                onResetAllProgress();
                setResetDone(true);
                setTimeout(() => setResetDone(false), 2500);
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: resetDone ? 'var(--accent-gold)' : 'var(--text-primary)',
              }}
            >
              {resetDone ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{t.settingsModal.resetConfirm}</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.settingsModal.resetAllProgress}</span>
                </>
              )}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
