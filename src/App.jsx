import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import {
  Sun,
  Moon,
  Sunset,
  BedDouble,
  LayoutGrid,
  Settings,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Check,
  Languages,
  PictureInPicture2,
  ShieldCheck,
} from 'lucide-react';
import adhkarData from './data/index.js';
import periodicAdhkar from './data/periodic_adhkar.json';
import { SUPPORTED_LANGUAGES, translations } from './i18n/translations';
import { getPeriodicCardTheme } from './utils/cardThemes';
import {
  checkOverlayPermissionsStatus,
  dismissNativeCornerReminder,
  isNativeAndroid,
  showFloatingPiPCard,
  showNativeCornerReminder,
  supportsDocumentPiP,
  syncNativeOverlayConfig,
  triggerNativeOverlayNow,
} from './utils/overlayBridge';
import {
  dismissCornerReminderToday,
  getTodayDateKey,
  loadDailyProgress,
  loadDismissedCornerReminders,
  loadLastPositions,
  loadSettings,
  saveDailyProgress,
  saveLastPositions,
  saveSettings,
} from './utils/storage';
import {
  buildSeasonalDailySchedules,
  getSeasonalTimesForDate,
  hhmmToMinutes,
} from './utils/seasonalSchedules';
import {
  checkDueDailyReminders,
  dispatchLocalNotification,
  getRandomPeriodicDhikr,
  isWithinQuietHours,
} from './utils/notifications';
import DhikrReader from './components/DhikrReader';
import OtherAdhkarView from './components/OtherAdhkarView';
import SettingsModal from './components/SettingsModal';
import PeriodicBanner from './components/PeriodicBanner';
import GreetingSplash from './components/GreetingSplash';
import PermissionsGateModal from './components/PermissionsGateModal';
import ShareSection from './components/ShareSection';
import CornerAdhkarReminder from './components/CornerAdhkarReminder';

export default function App() {
  const [settings, setSettings] = useState(() => loadSettings());
  const [progress, setProgress] = useState(() => loadDailyProgress());
  const [positions, setPositions] = useState(() => loadLastPositions());

  // Navigation state: 'home' | 'morning' | 'evening' | 'sleep' | 'other'
  const [view, setView] = useState(() => {
    if (typeof window !== 'undefined' && window.__DHIKR_PENDING_SECTION__) {
      const sec = window.__DHIKR_PENDING_SECTION__;
      delete window.__DHIKR_PENDING_SECTION__;
      if (sec === 'morning' || sec === 'evening' || sec === 'sleep') {
        return sec;
      }
    }
    return 'home';
  });
  const [sleepTab, setSleepTab] = useState('adhkar');
  const [otherSubCategory, setOtherSubCategory] = useState(null);
  const [showRulesPage, setShowRulesPage] = useState(false);
  const [showJawamiPdf, setShowJawamiPdf] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window !== 'undefined' && window.__DHIKR_SPLASH_SHOWN__) {
      return false;
    }
    return true;
  });
  const [isPermissionsGateOpen, setIsPermissionsGateOpen] = useState(false);
  const [permissionsVerified, setPermissionsVerified] = useState(() => !isNativeAndroid());
  const [exitToast, setExitToast] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissedCornerKeys, setDismissedCornerKeys] = useState(
    () => loadDismissedCornerReminders().keys
  );
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });
  const langMenuRef = useRef(null);
  const lastBackPressRef = useRef(0);
  const isPopNavigatingRef = useRef(false);
  const prevDepthRef = useRef(0);

  // Renewing dhikr card on Home
  const [featuredDhikr, setFeaturedDhikr] = useState(() => periodicAdhkar[0]);
  const [activeReminder, setActiveReminder] = useState(null);

  const language = settings.language || 'ar';
  const isRtl = language === 'ar';
  const t = translations[language] || translations.ar;
  const activeCardTheme = getPeriodicCardTheme(settings.periodicCardTheme);

  const updateSettings = useCallback(
    (nextSettings) => {
      setSettings(nextSettings);
      saveSettings(nextSettings);
      setDismissedCornerKeys([...loadDismissedCornerReminders().keys]);
    },
    []
  );

  // Keep native overlay & AlarmManager schedules synchronized when settings load
  useEffect(() => {
    syncNativeOverlayConfig(settings, t);
  }, [settings, t]);

  // Check remote version.json silently for future APK / app updates
  useEffect(() => {
    const CURRENT_BUILD = 130;
    const controller = new AbortController();
    fetch('https://dhikr-app-ten.vercel.app/version.json', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Number(data.build) > CURRENT_BUILD) {
          const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
          setUpdateInfo({
            version: data.version,
            url: isNative ? data.apkUrl : data.webUrl,
          });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Verify native Android permissions on mount so main page is never accessible without them
  useEffect(() => {
    if (!isNativeAndroid()) return;
    let cancelled = false;
    checkOverlayPermissionsStatus()
      .then((res) => {
        if (cancelled) return;
        const allOk =
          res.notifications === 'granted' &&
          res.overlay === 'granted' &&
          Boolean(res.batteryIgnored);
        setPermissionsVerified(allOk);
        if (!allOk) {
          setIsPermissionsGateOpen(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPermissionsVerified(false);
          setIsPermissionsGateOpen(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSplashFinish = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.__DHIKR_SPLASH_SHOWN__ = true;
      document.getElementById('pre-splash')?.remove();
    }
    setShowSplash(false);
    if (isNativeAndroid()) {
      checkOverlayPermissionsStatus().then((res) => {
        const allOk =
          res.notifications === 'granted' &&
          res.overlay === 'granted' &&
          Boolean(res.batteryIgnored);
        setPermissionsVerified(allOk);
        if (!allOk) {
          setIsPermissionsGateOpen(true);
        }
      });
    }
  }, []);

  useEffect(() => {
    document.getElementById('pre-splash')?.remove();
  }, []);

  // Scroll to top whenever entering a section or subcategory
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [view, sleepTab, otherSubCategory, showRulesPage, showJawamiPdf]);

  // Seed initial base + guard state so Swipe Back / popstate on Home shows exit confirmation
  useEffect(() => {
    window.history.replaceState({ dhikrRoot: true }, '');
    window.history.pushState({ dhikrBase: true }, '');
  }, []);

  // Navigation Back Stack: push only on forward transitions (never when popping back)
  useEffect(() => {
    const depth =
      (view !== 'home' ? 1 : 0) +
      (view === 'sleep' && sleepTab !== 'adhkar' ? 1 : 0) +
      (otherSubCategory || showRulesPage || showJawamiPdf ? 1 : 0) +
      (isSettingsOpen ? 1 : 0);

    if (isPopNavigatingRef.current) {
      isPopNavigatingRef.current = false;
      prevDepthRef.current = depth;
      return;
    }

    if (depth > prevDepthRef.current) {
      window.history.pushState(
        { view, sleepTab, otherSubCategory, showRulesPage, showJawamiPdf, isSettingsOpen },
        ''
      );
    }
    prevDepthRef.current = depth;
  }, [view, sleepTab, otherSubCategory, showRulesPage, showJawamiPdf, isSettingsOpen]);

  const navStateRef = useRef({
    view,
    sleepTab,
    otherSubCategory,
    showRulesPage,
    showJawamiPdf,
    isSettingsOpen,
    isPermissionsGateOpen,
    isLangMenuOpen,
  });

  useEffect(() => {
    navStateRef.current = {
      view,
      sleepTab,
      otherSubCategory,
      showRulesPage,
      showJawamiPdf,
      isSettingsOpen,
      isPermissionsGateOpen,
      isLangMenuOpen,
    };
  }, [
    view,
    sleepTab,
    otherSubCategory,
    showRulesPage,
    showJawamiPdf,
    isSettingsOpen,
    isPermissionsGateOpen,
    isLangMenuOpen,
  ]);

  useEffect(() => {
    const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
    let lastHandledAt = 0;

    const handleStepBack = () => {
      const nowTick = Date.now();
      if (nowTick - lastHandledAt < 80) return;
      lastHandledAt = nowTick;

      const s = navStateRef.current;
      if (s.isLangMenuOpen) {
        setIsLangMenuOpen(false);
        return;
      }
      if (s.isPermissionsGateOpen) {
        // Mandatory permissions gate cannot be bypassed via back button
        return;
      }
      if (s.isSettingsOpen) {
        isPopNavigatingRef.current = true;
        setIsSettingsOpen(false);
        return;
      }
      if (s.showJawamiPdf) {
        isPopNavigatingRef.current = true;
        setShowJawamiPdf(false);
        return;
      }
      if (s.otherSubCategory) {
        isPopNavigatingRef.current = true;
        setOtherSubCategory(null);
        return;
      }
      if (s.showRulesPage) {
        isPopNavigatingRef.current = true;
        setShowRulesPage(false);
        return;
      }
      if (s.view === 'sleep' && s.sleepTab !== 'adhkar') {
        isPopNavigatingRef.current = true;
        setSleepTab('adhkar');
        return;
      }
      if (s.view !== 'home') {
        isPopNavigatingRef.current = true;
        setSleepTab('adhkar');
        setView('home');
        return;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2500) {
        const nativePlugin = window.Capacitor?.Plugins?.DhikrOverlay;
        if (nativePlugin?.exitApp) {
          nativePlugin.exitApp().catch(() => CapApp.exitApp().catch(() => {}));
        } else {
          CapApp.exitApp().catch(() => {});
        }
      } else {
        lastBackPressRef.current = now;
        setExitToast(true);
        setTimeout(() => setExitToast(false), 2500);
        if (!isNative) {
          window.history.pushState({ dhikrBase: true }, '');
        }
      }
    };

    window.addEventListener('dhikr:hardwareBack', handleStepBack);
    if (!isNative) {
      window.addEventListener('popstate', handleStepBack);
    }

    let capHandle = null;
    if (isNative) {
      CapApp.addListener('backButton', handleStepBack)
        .then((h) => {
          capHandle = h;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('dhikr:hardwareBack', handleStepBack);
      if (!isNative) {
        window.removeEventListener('popstate', handleStepBack);
      }
      if (capHandle?.remove) capHandle.remove();
    };
  }, []);

  // Close language dropdown on outside click or Escape
  useEffect(() => {
    if (!isLangMenuOpen) return;
    const handleClickOutside = (e) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target)) {
        setIsLangMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLangMenuOpen]);

  // Resolve effective dark/light theme
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark =
    settings.themeMode === 'dark' ||
    (settings.themeMode === 'system' && systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');

    root.lang = language;
    root.dir = isRtl ? 'rtl' : 'ltr';

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0B141A' : '#0E3B33');
    }
  }, [isDark, language, isRtl]);

  const handleDismissCornerReminder = useCallback((sectionKey) => {
    const updated = dismissCornerReminderToday(sectionKey);
    setDismissedCornerKeys([...updated]);
    dismissNativeCornerReminder();
  }, []);

  const openAdhkarSectionDirectly = useCallback(
    (sec) => {
      if (sec !== 'morning' && sec !== 'evening' && sec !== 'sleep') return;
      if (typeof window !== 'undefined') {
        window.__DHIKR_SPLASH_SHOWN__ = true;
        window.__DHIKR_PENDING_SECTION__ = null;
        document.getElementById('pre-splash')?.remove();
      }
      setShowSplash(false);
      setIsSettingsOpen(false);
      setIsPermissionsGateOpen(false);
      setShowRulesPage(false);
      setShowJawamiPdf(false);
      setOtherSubCategory(null);
      handleDismissCornerReminder(sec);
      setView(sec);
    },
    [handleDismissCornerReminder]
  );

  // Listen for native Android corner badge / notification tap -> dismiss reminder & open section directly
  useEffect(() => {
    const pending = window.__DHIKR_PENDING_SECTION__;
    if (pending === 'morning' || pending === 'evening' || pending === 'sleep') {
      openAdhkarSectionDirectly(pending);
    }
    const native = window.Capacitor?.Plugins?.DhikrOverlay;
    if (native?.consumePendingSection) {
      native
        .consumePendingSection()
        .then((res) => {
          const sec = res?.section;
          if (sec === 'morning' || sec === 'evening' || sec === 'sleep') {
            openAdhkarSectionDirectly(sec);
          }
        })
        .catch(() => {});
    }

    const handler = (e) => {
      openAdhkarSectionDirectly(e?.detail);
    };
    window.addEventListener('dhikr:openSection', handler);
    return () => window.removeEventListener('dhikr:openSection', handler);
  }, [openAdhkarSectionDirectly]);

  // Auto-rollover daily progress, seasonal schedule times, and active period
  useEffect(() => {
    const checkDate = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
      const today = getTodayDateKey();
      setProgress((prev) => {
        if (prev.date !== today) {
          const fresh = { date: today, counts: {}, customTargets: {}, mulkRead: false };
          saveDailyProgress(fresh);
          setDismissedCornerKeys([]);
          setSettings((curr) => {
            if (curr.autoSeasonalTimes === false) return curr;
            const refreshed = {
              ...curr,
              dailySchedules: buildSeasonalDailySchedules(curr.dailySchedules, d),
            };
            saveSettings(refreshed);
            return refreshed;
          });
          return fresh;
        }
        return prev;
      });
    };
    const id = setInterval(checkDate, 60_000);
    return () => clearInterval(id);
  }, []);

  // Auto-rotate the Home "Renewing Dhikr" card every 18 seconds
  useEffect(() => {
    const id = setInterval(() => {
      setFeaturedDhikr((prev) => getRandomPeriodicDhikr(prev?.id));
    }, 18_000);
    return () => clearInterval(id);
  }, []);

  // Periodic reminder interval timer
  useEffect(() => {
    if (settings.floatingOverlayEnabled === false) return;
    if (!settings.periodicInterval || settings.periodicInterval <= 0) return;

    const ms = settings.periodicInterval * 60 * 1000;
    const id = setInterval(() => {
      const now = new Date();
      if (
        isWithinQuietHours(
          now,
          settings.quietHoursEnabled,
          settings.quietStart,
          settings.quietEnd
        )
      ) {
        return;
      }
      const pick = getRandomPeriodicDhikr();
      // Periodic Dhikr shows only the floating rectangular card on the right (no system notification)
      triggerNativeOverlayNow();
      setActiveReminder({ ...pick, label: t.periodicBanner.title });
    }, ms);

    return () => clearInterval(id);
  }, [
    settings.floatingOverlayEnabled,
    settings.periodicInterval,
    settings.quietHoursEnabled,
    settings.quietStart,
    settings.quietEnd,
    language,
    t.periodicBanner.title,
  ]);

  // Daily scheduled reminders check (on Web/iOS only; Android uses native AlarmManager)
  useEffect(() => {
    if (isNativeAndroid()) return undefined;
    const runCheck = () => {
      const due = checkDueDailyReminders(settings, t);
      if (due) {
        const pick = getRandomPeriodicDhikr();
        dispatchLocalNotification(due.title, due.body || pick.arabic_text);
        setActiveReminder({
          ...pick,
          label: due.title,
        });
      }
    };
    runCheck();
    const id = setInterval(runCheck, 15_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') runCheck();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', runCheck);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', runCheck);
    };
  }, [settings, t]);

  const handleUpdateCount = useCallback((id, nextCount) => {
    setProgress((prev) => {
      const nextCounts = { ...prev.counts, [id]: nextCount };
      // Shared daily 100x Tahlil counter between Morning (morning-20) and Evening (evening-18)
      if (id === 'morning-20' || id === 'evening-18') {
        nextCounts['morning-20'] = nextCount;
        nextCounts['evening-18'] = nextCount;
      }
      const next = {
        ...prev,
        counts: nextCounts,
      };
      saveDailyProgress(next);
      return next;
    });
  }, []);

  const handleToggleCustomTarget = useCallback((id, target) => {
    setProgress((prev) => {
      const currentVal = prev.counts[id] || 0;
      const next = {
        ...prev,
        counts: {
          ...prev.counts,
          [id]: Math.min(currentVal, target),
        },
        customTargets: {
          ...prev.customTargets,
          [id]: target,
        },
      };
      saveDailyProgress(next);
      return next;
    });
  }, []);

  const handleToggleMulkRead = useCallback(() => {
    setProgress((prev) => {
      const next = { ...prev, mulkRead: !prev.mulkRead };
      saveDailyProgress(next);
      return next;
    });
  }, []);

  const handleResetAllProgress = useCallback(() => {
    const fresh = {
      date: getTodayDateKey(),
      counts: {},
      customTargets: {},
      mulkRead: false,
    };
    setProgress(fresh);
    saveDailyProgress(fresh);
  }, []);

  const handleSavePosition = useCallback((sectionKey, idx) => {
    setPositions((prev) => {
      if (prev[sectionKey] === idx) return prev;
      const next = { ...prev, [sectionKey]: idx };
      saveLastPositions(next);
      return next;
    });
  }, []);

  const handleTriggerTestNotification = useCallback(() => {
    const pick = getRandomPeriodicDhikr();
    // Periodic Dhikr uses the floating rectangular card on the right (no system notification)
    triggerNativeOverlayNow();
    setActiveReminder({ ...pick, label: t.periodicBanner.title });
  }, [t.periodicBanner.title]);

  const handlePopOutFloatingCard = useCallback(async () => {
    const shownNative = await triggerNativeOverlayNow();
    if (shownNative) return;
    if (supportsDocumentPiP()) {
      const ok = await showFloatingPiPCard(
        featuredDhikr,
        language,
        settings.periodicCardTheme,
        t
      );
      if (ok) return;
    }
    handleTriggerTestNotification();
  }, [
    featuredDhikr,
    handleTriggerTestNotification,
    language,
    settings.periodicCardTheme,
    t,
  ]);

  // Partition dataset
  const morningItems = useMemo(
    () => adhkarData.filter((x) => x.category === 'morning'),
    []
  );
  const tahlilDoneCount = Math.max(
    progress.counts?.['morning-20'] || 0,
    progress.counts?.['evening-18'] || 0
  );
  const eveningItems = useMemo(
    () =>
      adhkarData.filter(
        (x) =>
          x.category === 'evening' &&
          !(x.id === 'evening-18' && tahlilDoneCount >= 100)
      ),
    [tahlilDoneCount]
  );
  const sleepItems = useMemo(
    () => adhkarData.filter((x) => x.category === 'sleep'),
    []
  );

  const countCompleted = useCallback(
    (items) =>
      items.filter((item) => {
        const target = progress.customTargets?.[item.id] || item.count || 1;
        return (progress.counts?.[item.id] || 0) >= target;
      }).length,
    [progress]
  );

  const morningDone = countCompleted(morningItems);
  const eveningDone = countCompleted(eveningItems);
  const sleepDone = countCompleted(sleepItems);

  // Persistent middle-right reminder (Morning / Evening / Sleep) aligned with seasonal times + notification
  const activeCornerReminder = useMemo(() => {
    if (isSettingsOpen) return null;
    const seasonal = getSeasonalTimesForDate();
    const morningEnabled = settings.dailySchedules?.morning?.enabled !== false;
    const eveningEnabled = settings.dailySchedules?.evening?.enabled !== false;
    const sleepEnabled = settings.dailySchedules?.sleep?.enabled !== false;

    const morningStart = hhmmToMinutes(settings.dailySchedules?.morning?.time || seasonal.morning);
    const eveningStart = hhmmToMinutes(settings.dailySchedules?.evening?.time || seasonal.evening);
    const sleepStart = hhmmToMinutes(settings.dailySchedules?.sleep?.time || seasonal.sleep);
    const morningEnd = 12 * 60;
    const sleepNightCutoff = Math.min(morningStart, 4 * 60);

    let key = null;
    const candidates = [];

    if (
      morningEnabled &&
      !dismissedCornerKeys.includes('morning') &&
      nowMinutes >= morningStart &&
      nowMinutes < morningEnd &&
      morningDone < morningItems.length
    ) {
      candidates.push({ key: 'morning', start: morningStart });
    }

    const eveningEnd = sleepStart > eveningStart ? sleepStart : 24 * 60;
    if (
      eveningEnabled &&
      !dismissedCornerKeys.includes('evening') &&
      nowMinutes >= eveningStart &&
      nowMinutes < eveningEnd &&
      eveningDone < eveningItems.length
    ) {
      candidates.push({ key: 'evening', start: eveningStart });
    }

    if (
      sleepEnabled &&
      !dismissedCornerKeys.includes('sleep') &&
      (nowMinutes >= sleepStart || nowMinutes < sleepNightCutoff) &&
      sleepDone + (progress.mulkRead ? 1 : 0) < sleepItems.length + 1
    ) {
      candidates.push({
        key: 'sleep',
        start: nowMinutes < sleepNightCutoff ? sleepStart - 24 * 60 : sleepStart,
      });
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.start - a.start);
      key = candidates[0].key;
    }

    if (!key) return null;
    const bodyMap = {
      morning: t.settingsModal.morningReminderBody,
      evening: t.settingsModal.eveningReminderBody,
      sleep: t.settingsModal.sleepReminderBody,
    };
    return {
      key,
      label: t.sections[key]?.title,
      body: bodyMap[key] || t.sections[key]?.title,
    };
  }, [
    isSettingsOpen,
    nowMinutes,
    settings.dailySchedules,
    morningDone,
    morningItems.length,
    eveningDone,
    eveningItems.length,
    sleepDone,
    progress.mulkRead,
    sleepItems.length,
    dismissedCornerKeys,
    t.sections,
    t.settingsModal.morningReminderBody,
    t.settingsModal.eveningReminderBody,
    t.settingsModal.sleepReminderBody,
  ]);

  // Keep native corner reminder hidden while the user is inside the app
  useEffect(() => {
    dismissNativeCornerReminder();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        dismissNativeCornerReminder();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      {/* Persistent Top Navbar */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md pt-3 pb-1 sm:py-0"
        style={{
          backgroundColor: isDark
            ? 'rgba(15, 23, 42, 0.9)'
            : 'rgba(250, 249, 246, 0.92)',
          borderBottom: '1px solid var(--border-color)',
          paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)',
        }}
      >
        <div className="max-w-3xl mx-auto px-3.5 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setView('home');
              setSleepTab('adhkar');
              setOtherSubCategory(null);
              setShowRulesPage(false);
              setShowJawamiPdf(false);
            }}
            className="flex items-center gap-2.5 cursor-pointer text-start min-w-0"
          >
            <img
              src="/logo.jpg?v=2"
              alt={t.appName}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover shadow-xs border shrink-0"
              style={{ borderColor: 'var(--accent-gold)' }}
            />
            <div className="min-w-0">
              <div
                className="text-lg sm:text-xl font-extrabold leading-tight truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.appName}
              </div>
              <div
                className="text-[11px] font-medium truncate hidden sm:block"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.appSubtitle}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Language Dropdown Menu */}
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setIsLangMenuOpen((open) => !open)}
                aria-expanded={isLangMenuOpen}
                aria-haspopup="listbox"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                style={{
                  backgroundColor: isLangMenuOpen
                    ? 'var(--accent-gold-soft)'
                    : 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  border: isLangMenuOpen
                    ? '1px solid var(--accent-gold)'
                    : '1px solid var(--border-color)',
                }}
                title={t.settingsModal.language}
              >
                <Languages className="w-4 h-4" style={{ color: 'var(--accent-gold)' }} />
                <span className="uppercase">{language}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {isLangMenuOpen && (
                <div
                  role="listbox"
                  aria-label={t.settingsModal.language}
                  className={`absolute top-full mt-2 w-40 rounded-2xl p-1.5 shadow-xl z-50 ${
                    isRtl ? 'left-0' : 'right-0'
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const active = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          updateSettings({ ...settings, language: lang.code });
                          setIsLangMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent-gold-soft)'
                            : 'transparent',
                          color: active ? 'var(--accent-gold)' : 'var(--text-primary)',
                        }}
                      >
                        <span>{lang.label}</span>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Settings Trigger */}
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label={t.settings}
              title={t.settings}
              className="p-2.5 rounded-xl cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'home' && (
          <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-4 pb-14 flex flex-col gap-4 sm:gap-5">
            {/* Hero Brand Banner featuring the custom Dhikr Logo */}
            <div
              className="rounded-3xl p-4 sm:p-6 flex items-center justify-between gap-4 shadow-sm"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, #13222A 0%, #091318 100%)'
                  : 'linear-gradient(135deg, #0E3B33 0%, #07241F 100%)',
                border: '1px solid rgba(212, 175, 106, 0.38)',
              }}
            >
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <img
                  src="/logo.jpg?v=2"
                  alt={t.appName}
                  className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl object-cover shrink-0 shadow-md"
                  style={{ border: '1.5px solid #D4AF6A' }}
                />
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                    {t.appName}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-200/90 mt-0.5 line-clamp-2">
                    {t.appSubtitle}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPermissionsGateOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white/10 text-[#FAF7F0] hover:bg-white/15 cursor-pointer"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#D4AF6A]/20 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-3 h-3 text-[#D4AF6A]" />
                      </span>
                      <span>{t.permissionsGate.title}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Renewing Dhikr Card (Customizable Theme + Floating Overlay) */}
            <div
              className="rounded-3xl px-4 py-3 sm:px-6 sm:py-3.5 shadow-md transition-all"
              style={{
                background: activeCardTheme.background,
                border: `1.5px solid ${activeCardTheme.borderColor}`,
                color: activeCardTheme.textColor,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: activeCardTheme.chipBg,
                    color: activeCardTheme.accentColor,
                  }}
                >
                  {t.dhikrOfMoment}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Pop-out Floating Overlay Button */}
                  <button
                    type="button"
                    onClick={handlePopOutFloatingCard}
                    title={t.settingsModal.popOutFloatingBtn}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-lg cursor-pointer transition-colors"
                    style={{
                      backgroundColor: activeCardTheme.buttonBg,
                      color: activeCardTheme.accentColor,
                    }}
                  >
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFeaturedDhikr((prev) => getRandomPeriodicDhikr(prev?.id))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-lg cursor-pointer transition-colors"
                    style={{
                      backgroundColor: activeCardTheme.buttonBg,
                      color: activeCardTheme.textColor,
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.nextDhikr}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center min-h-[54px] py-1.5">
                <p
                  dir="rtl"
                  className="font-arabic-script text-center w-full break-words font-extrabold"
                  style={{
                    fontSize: '22px',
                    lineHeight: 1.75,
                    color: activeCardTheme.textColor,
                  }}
                >
                  {featuredDhikr.arabic_text}
                </p>
              </div>

              {language !== 'ar' && (
                <div
                  className="mt-2 pt-2 border-t text-center space-y-1"
                  style={{ borderColor: 'rgba(212, 175, 106, 0.25)' }}
                >
                  {settings.showTransliteration && (
                    <p className="text-xs italic" style={{ color: activeCardTheme.subtextColor }}>
                      {featuredDhikr.transliteration}
                    </p>
                  )}
                  <p className="text-sm" style={{ color: activeCardTheme.textColor }}>
                    {featuredDhikr.translations?.[language] ||
                      featuredDhikr.translations?.en}
                  </p>
                </div>
              )}
            </div>

            {/* Balanced 2x2 Section Grid (Morning, Evening, Sleep [with Al-Mulk], Other Adhkar) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* 1. Morning Adhkar */}
              <SectionCard
                icon={Sun}
                title={t.sections.morning.title}
                subtitle={t.sections.morning.subtitle}
                badge={t.sections.morning.badge}
                done={morningDone}
                total={morningItems.length}
                isRtl={isRtl}
                onClick={() => setView('morning')}
              />

              {/* 2. Evening Adhkar */}
              <SectionCard
                icon={Sunset}
                title={t.sections.evening.title}
                subtitle={t.sections.evening.subtitle}
                badge={t.sections.evening.badge}
                done={eveningDone}
                total={eveningItems.length}
                isRtl={isRtl}
                onClick={() => setView('evening')}
              />

              {/* 3. Sleep Adhkar (includes Surah Al-Mulk & Etiquette) */}
              <SectionCard
                icon={BedDouble}
                title={t.sections.sleep.title}
                subtitle={t.sections.sleep.subtitle}
                badge={t.sections.sleep.badge}
                done={sleepDone + (progress.mulkRead ? 1 : 0)}
                total={sleepItems.length + 1}
                isRtl={isRtl}
                onClick={() => setView('sleep')}
              />

              {/* 4. Other Daily Adhkar (Pure Adhkar without counters) */}
              <SectionCard
                icon={LayoutGrid}
                title={t.sections.other.title}
                subtitle={t.sections.other.subtitle}
                badge={t.sections.other.badge}
                isRtl={isRtl}
                onClick={() => {
                  setOtherSubCategory(null);
                  setShowRulesPage(false);
                  setShowJawamiPdf(false);
                  setView('other');
                }}
              />
            </div>

            {/* Social Sharing & Website Download Link Section */}
            <ShareSection t={t} />

            {updateInfo && (
              <div
                className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--accent-gold-soft)',
                  border: '1px solid var(--accent-gold)',
                }}
              >
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                  {t.settingsModal.appUpdateAvailable} • v{updateInfo.version}
                </span>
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
              </div>
            )}
          </div>
        )}

        {view === 'morning' && (
          <DhikrReader
            key="morning"
            title={t.sections.morning.title}
            items={morningItems}
            sectionKey="morning"
            language={language}
            t={t}
            settings={settings}
            onUpdateSettings={updateSettings}
            counts={progress.counts}
            customTargets={progress.customTargets}
            onUpdateCount={handleUpdateCount}
            onToggleCustomTarget={handleToggleCustomTarget}
            initialIndex={0}
            onSavePosition={handleSavePosition}
            onBack={() => setView('home')}
          />
        )}

        {view === 'evening' && (
          <DhikrReader
            key="evening"
            title={t.sections.evening.title}
            items={eveningItems}
            sectionKey="evening"
            language={language}
            t={t}
            settings={settings}
            onUpdateSettings={updateSettings}
            counts={progress.counts}
            customTargets={progress.customTargets}
            onUpdateCount={handleUpdateCount}
            onToggleCustomTarget={handleToggleCustomTarget}
            initialIndex={0}
            onSavePosition={handleSavePosition}
            onBack={() => setView('home')}
          />
        )}

        {view === 'sleep' && (
          <DhikrReader
            key="sleep"
            title={t.sections.sleep.title}
            items={sleepItems}
            sectionKey="sleep"
            language={language}
            t={t}
            settings={settings}
            onUpdateSettings={updateSettings}
            counts={progress.counts}
            customTargets={progress.customTargets}
            onUpdateCount={handleUpdateCount}
            onToggleCustomTarget={handleToggleCustomTarget}
            initialIndex={0}
            onSavePosition={handleSavePosition}
            onBack={() => setView('home')}
            isSleepSection
            mulkRead={progress.mulkRead}
            onToggleMulkRead={handleToggleMulkRead}
            sleepTab={sleepTab}
            onChangeSleepTab={setSleepTab}
          />
        )}

        {view === 'other' && (
          <OtherAdhkarView
            language={language}
            t={t}
            allAdhkar={adhkarData}
            settings={settings}
            onUpdateSettings={updateSettings}
            selectedSubCategory={otherSubCategory}
            showRulesPage={showRulesPage}
            showJawamiPdf={showJawamiPdf}
            onSelectSubCategory={(catId) => setOtherSubCategory(catId)}
            onOpenRules={() => setShowRulesPage(true)}
            onOpenJawamiPdf={() => setShowJawamiPdf(true)}
            onCloseJawamiPdf={() => setShowJawamiPdf(false)}
            onBack={() => {
              if (showJawamiPdf) setShowJawamiPdf(false);
              else if (otherSubCategory) setOtherSubCategory(null);
              else if (showRulesPage) setShowRulesPage(false);
              else setView('home');
            }}
          />
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        onResetAllProgress={handleResetAllProgress}
        onTriggerTestNotification={handleTriggerTestNotification}
        updateInfo={updateInfo}
        t={t}
      />

      {/* Periodic Floating Card (no logo inside) */}
      <PeriodicBanner
        key={activeReminder ? `${activeReminder.id}-${activeReminder.label}` : 'none'}
        reminder={activeReminder}
        language={language}
        cardThemeKey={settings.periodicCardTheme}
        t={t}
        onDismiss={() => setActiveReminder(null)}
      />

      {/* Exit Confirmation Toast on Home */}
      {exitToast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] px-4 py-2 rounded-full text-xs font-bold shadow-lg"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: '#FFFFFF',
          }}
        >
          {language === 'ar'
            ? 'اضغط مرة أخرى للخروج'
            : language === 'fr'
            ? 'Appuyez encore pour quitter'
            : 'Press back again to exit'}
        </div>
      )}

      {/* Opening Islamic Greeting Splash Screen */}
      {showSplash && <GreetingSplash onComplete={handleSplashFinish} t={t} />}

      {/* Mandatory Permissions Setup Modal (blocks main page until all permissions are granted) */}
      <PermissionsGateModal
        isOpen={!showSplash && (isPermissionsGateOpen || (isNativeAndroid() && !permissionsVerified))}
        t={t}
        onConfirmed={() => {
          updateSettings({ ...settings, permissionsCompleted: true });
          setPermissionsVerified(true);
          setIsPermissionsGateOpen(false);
        }}
      />
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  subtitle,
  badge,
  done,
  total,
  isRtl,
  onClick,
}) {
  const hasProgress = typeof done === 'number' && typeof total === 'number' && total > 0;
  const isComplete = hasProgress && done >= total;
  const percent = hasProgress ? Math.round((done / total) * 100) : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full h-full text-start rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-sm transition-transform active:scale-[0.99] cursor-pointer"
      style={{
        backgroundColor: 'var(--bg-card)',
        border: isComplete
          ? '1.5px solid var(--accent-gold)'
          : '1px solid var(--border-color)',
      }}
    >
      <div className="flex items-start justify-between gap-3 w-full">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
          style={{
            backgroundColor: isComplete ? 'var(--accent-gold-soft)' : 'var(--bg-subtle)',
            color: isComplete ? 'var(--accent-gold)' : 'var(--accent-primary)',
          }}
        >
          <Icon className="w-5 h-5" />
        </div>

        <span
          className="text-[11px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1 shrink-0"
          style={{
            backgroundColor: isComplete ? 'var(--accent-gold-soft)' : 'var(--bg-subtle)',
            color: isComplete ? 'var(--accent-gold)' : 'var(--text-secondary)',
          }}
        >
          {isComplete && <CheckCircle2 className="w-3 h-3" />}
          <span>{badge}</span>
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 w-full">
        <div className="min-w-0">
          <h2 className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h2>
          <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        </div>
        {isRtl ? (
          <ChevronLeft className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
        ) : (
          <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
        )}
      </div>

      {hasProgress && (
        <div className="w-full">
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${percent}%`,
                backgroundColor: isComplete ? 'var(--accent-gold)' : 'var(--accent-primary)',
              }}
            />
          </div>
        </div>
      )}
    </button>
  );
}
