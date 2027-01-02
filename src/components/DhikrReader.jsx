import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Repeat,
  Hand,
  Minus,
  Plus,
} from 'lucide-react';
import GoldenNumberBadge from './GoldenNumberBadge';
import JawamiQuranCard from './JawamiQuranCard';
import SurahMulkReader from './SurahMulkReader';
import { triggerCompleteHaptic, triggerTapHaptic } from '../utils/haptics';
import rulesData from '../data/rules_etiquette.json';

function getFingerCountMessage(item, language) {
  if (language === 'en') {
    return 'Counting with your fingers is preferred following the Sunnah, as they will be questioned and made to speak.';
  }
  if (language === 'fr') {
    return 'Il est préférable de compter sur les doigts selon la Sunna, car ils seront interrogés et parleront.';
  }
  const normalized = (item?.arabic_text || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\s+/g, ' ');
  const hasTasbih = normalized.includes('سبحان الله');
  const hasTahmid = normalized.includes('الحمد لله');
  const hasTakbir = normalized.includes('الله أكبر') || normalized.includes('الله اكبر');

  if (hasTasbih && !hasTahmid && !hasTakbir) {
    return 'يُفضَّل التسبيح بالأنامل (أصابع اليد) اقتداءً بالسنة النبوية، فإنهنَّ مسؤولاتٌ مستنطقات';
  }
  if (hasTahmid && !hasTasbih && !hasTakbir) {
    return 'يُفضَّل التحميد بالأنامل (أصابع اليد) اقتداءً بالسنة النبوية، فإنهنَّ مسؤولاتٌ مستنطقات';
  }
  if (hasTakbir && !hasTasbih && !hasTahmid) {
    return 'يُفضَّل التكبير بالأنامل (أصابع اليد) اقتداءً بالسنة النبوية، فإنهنَّ مسؤولاتٌ مستنطقات';
  }
  return 'يُفضَّل استعمال أصابع اليد للعدّ اقتداءً بالسنة النبوية، فإنهنَّ مسؤولاتٌ مستنطقات';
}

export default function DhikrReader({
  title,
  items,
  sectionKey,
  language,
  t,
  settings,
  onUpdateSettings,
  counts,
  customTargets,
  onUpdateCount,
  onToggleCustomTarget,
  initialIndex = 0,
  onSavePosition,
  onBack,
  isSleepSection = false,
  showCounter = true,
  mulkRead = false,
  onToggleMulkRead,
  sleepTab: controlledSleepTab,
  onChangeSleepTab,
}) {
  const effectiveItems = useMemo(() => {
    if (!isSleepSection) return items;
    const mulkEntry = {
      id: 'sleep-mulk',
      category: 'sleep',
      sub_category: 'readings',
      count: 1,
      isSurahMulk: true,
    };
    return [mulkEntry, ...items];
  }, [isSleepSection, items]);

  const safeInitial = Math.min(
    Math.max(initialIndex || 0, 0),
    Math.max(effectiveItems.length - 1, 0)
  );
  const [rawIndex, setCurrentIndex] = useState(safeInitial);
  const [pulseKey, setPulseKey] = useState(0);
  // Sleep section tabs: 'adhkar' | 'mulk' | 'etiquette'
  const [internalSleepTab, setInternalSleepTab] = useState('adhkar');
  const sleepTab = controlledSleepTab ?? internalSleepTab;
  const setSleepTab = onChangeSleepTab ?? setInternalSleepTab;
  const autoAdvanceTimerRef = useRef(null);
  const touchStartRef = useRef(null);

  const isRtl = language === 'ar';
  const currentIndex = Math.min(rawIndex, Math.max(effectiveItems.length - 1, 0));
  const currentItem = effectiveItems[currentIndex] || effectiveItems[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [sleepTab]);

  const getTargetForItem = (item) => {
    if (!item) return 1;
    if (customTargets && customTargets[item.id]) {
      return customTargets[item.id];
    }
    return item.count || 1;
  };

  const isItemCompleted = (item) => {
    if (!item) return false;
    if (item.isSurahMulk) return Boolean(mulkRead);
    return (counts[item.id] || 0) >= getTargetForItem(item);
  };

  const currentTarget = getTargetForItem(currentItem);
  const currentCount = currentItem?.isSurahMulk
    ? mulkRead
      ? 1
      : 0
    : currentItem
    ? counts[currentItem.id] || 0
    : 0;
  const isCurrentDone = showCounter && isItemCompleted(currentItem);

  const completedInSection = showCounter
    ? effectiveItems.filter((item) => isItemCompleted(item)).length
    : 0;
  const allCompleted =
    showCounter &&
    effectiveItems.length > 0 &&
    completedInSection === effectiveItems.length;

  useEffect(() => {
    onSavePosition?.(sectionKey, currentIndex);
  }, [sectionKey, currentIndex, onSavePosition]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const clearPendingAdvance = () => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  };

  const goToIndex = (nextIdx) => {
    clearPendingAdvance();
    if (nextIdx >= 0 && nextIdx < effectiveItems.length) {
      setCurrentIndex(nextIdx);
    }
  };

  const isAutoExitSection =
    sectionKey === 'morning' || sectionKey === 'evening' || sectionKey === 'sleep';
  const isLastItem = currentIndex >= effectiveItems.length - 1;

  const handleAdvanceFromCard = () => {
    if (showCounter && currentItem && !currentItem.isSurahMulk) {
      onUpdateCount?.(currentItem.id, currentTarget);
    }
    if (!isLastItem) {
      goToIndex(currentIndex + 1);
      return;
    }
    if (isAutoExitSection) {
      onSavePosition?.(sectionKey, 0);
      onBack?.();
    }
  };

  const handleCardTap = () => {
    if (!showCounter || !currentItem || currentItem.isSurahMulk) return;
    if (currentCount >= currentTarget) {
      if (currentIndex < effectiveItems.length - 1) {
        triggerTapHaptic(settings.hapticsEnabled);
        goToIndex(currentIndex + 1);
      }
      return;
    }

    const nextCount = currentCount + 1;
    setPulseKey((k) => k + 1);
    onUpdateCount(currentItem.id, nextCount);

    if (nextCount >= currentTarget) {
      triggerCompleteHaptic(settings.hapticsEnabled);
      clearPendingAdvance();
      if (currentIndex < effectiveItems.length - 1) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          setCurrentIndex((prev) =>
            prev < effectiveItems.length - 1 ? prev + 1 : prev
          );
        }, 460);
      }
    } else {
      triggerTapHaptic(settings.hapticsEnabled);
    }
  };

  const handleMulkCompleteInFlow = () => {
    const nextRead = !mulkRead;
    onToggleMulkRead?.();
    if (nextRead) {
      triggerCompleteHaptic(settings.hapticsEnabled);
      clearPendingAdvance();
      if (currentIndex < effectiveItems.length - 1) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          setCurrentIndex((prev) =>
            prev < effectiveItems.length - 1 ? prev + 1 : prev
          );
        }, 460);
      }
    }
  };

  const handleResetItem = (e) => {
    e.stopPropagation();
    clearPendingAdvance();
    if (!currentItem) return;
    onUpdateCount(currentItem.id, 0);
  };

  const handleResetSection = () => {
    clearPendingAdvance();
    items.forEach((item) => onUpdateCount(item.id, 0));
    if (isSleepSection && mulkRead) {
      onToggleMulkRead?.();
    }
    setCurrentIndex(0);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.2) return;

    if (isRtl) {
      if (dx > 0) goToIndex(currentIndex + 1);
      else goToIndex(currentIndex - 1);
    } else {
      if (dx < 0) goToIndex(currentIndex + 1);
      else goToIndex(currentIndex - 1);
    }
  };

  const subGroupLabel =
    isSleepSection && currentItem?.sub_category
      ? t.reader.subGroups[currentItem.sub_category]
      : null;

  return (
    <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pb-10 pt-3 flex flex-col gap-3.5">
      {/* Reader Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-color)',
          }}
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span>{t.back}</span>
        </button>

        <div className="text-center flex-1 min-w-0 px-1">
          <h1
            className="text-sm sm:text-lg font-bold truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {title}
          </h1>
          {(!isSleepSection || sleepTab === 'adhkar') && (
            <p className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {currentIndex + 1} {t.reader.of} {effectiveItems.length}
              {showCounter ? ` • ${completedInSection} ${t.completedCount}` : ''}
            </p>
          )}
        </div>

        {/* Quick Font & Optional Haptic Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                fontSize: Math.max(18, settings.fontSize - 2),
              })
            }
            aria-label="Decrease font size"
            className="p-2 rounded-xl transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                fontSize: Math.min(34, settings.fontSize + 2),
              })
            }
            aria-label="Increase font size"
            className="p-2 rounded-xl transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sleep Section Tabs: Adhkar & Duas | Surah Al-Mulk | Sleep Etiquette */}
      {isSleepSection && (
        <div
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          {[
            { key: 'adhkar', label: t.reader.sleepTabs.adhkar },
            { key: 'mulk', label: t.reader.sleepTabs.mulk },
            { key: 'etiquette', label: t.reader.sleepTabs.etiquette },
          ].map((tab) => {
            const active = sleepTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSleepTab(tab.key)}
                className="py-2 px-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer truncate"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Embedded Surah Al-Mulk Tab inside Sleep Adhkar */}
      {isSleepSection && sleepTab === 'mulk' && (
        <SurahMulkReader
          language={language}
          t={t}
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          mulkRead={mulkRead}
          onToggleMulkRead={onToggleMulkRead}
          onFinishMulk={() => {
            if (!mulkRead) {
              onToggleMulkRead?.();
            }
            setSleepTab('adhkar');
            const mulkIdx = effectiveItems.findIndex((item) => item.isSurahMulk);
            const targetIdx =
              mulkIdx !== -1 && mulkIdx + 1 < effectiveItems.length
                ? mulkIdx + 1
                : Math.min(currentIndex + 1, effectiveItems.length - 1);
            goToIndex(targetIdx);
          }}
          embedded
        />
      )}

      {/* Sleep Etiquette Tab inside Sleep Adhkar */}
      {isSleepSection && sleepTab === 'etiquette' && (
        <div
          className="rounded-3xl p-4 sm:p-6 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div className="flex items-center gap-2 pb-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
            <h2 className="text-sm sm:text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {t.reader.sleepEtiquetteTitle}
            </h2>
          </div>

          <div className="space-y-3">
            {rulesData.sleep_etiquette.items.map((etiquette) => (
              <div
                key={etiquette.id}
                className="rounded-2xl p-4"
                style={{ backgroundColor: 'var(--bg-evidence)' }}
              >
                <div
                  className="text-xs sm:text-sm font-bold mb-1.5"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {etiquette.title[language] || etiquette.title.ar}
                </div>
                <p
                  className="leading-relaxed font-arabic-script"
                  dir="rtl"
                  style={{
                    fontSize: `${Math.max(settings.fontSize - 2, 18)}px`,
                    color: 'var(--text-primary)',
                  }}
                >
                  {etiquette.text.ar}
                </p>
                {language !== 'ar' && (
                  <p className="text-xs sm:text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {etiquette.text[language]}
                  </p>
                )}
                <div className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  {etiquette.evidence[language] || etiquette.evidence.ar}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => setSleepTab('adhkar')}
              className="px-5 py-2.5 rounded-2xl text-sm font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
            >
              {t.reader.startSleepAdhkar}
            </button>
          </div>
        </div>
      )}

      {/* Standard Dhikr-by-Dhikr Reader */}
      {(!isSleepSection || sleepTab === 'adhkar') && (
        <>
          {/* Top Progress Bar */}
          <div className="w-full">
            <div
              className="h-2 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${((currentIndex + 1) / Math.max(effectiveItems.length, 1)) * 100}%`,
                  backgroundColor: allCompleted ? 'var(--accent-gold)' : 'var(--accent-primary)',
                }}
              />
            </div>
          </div>

          {/* All Completed Banner (only when counter is enabled) */}
          {allCompleted && (
            <div
              className="rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--accent-gold-soft)',
                border: '1px solid var(--accent-gold)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
                <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  {t.reader.allCompleted}
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetSection}
                className="text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
              >
                {t.reader.resetSection}
              </button>
            </div>
          )}

          {/* Reference card to Surah Al-Mulk inside Sleep Adhkar & Duas tab */}
          {currentItem?.isSurahMulk && (
            <div
              className="rounded-3xl p-5 sm:p-7 shadow-sm flex flex-col gap-5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: mulkRead
                  ? '1.5px solid var(--accent-gold)'
                  : '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <GoldenNumberBadge number={currentIndex + 1} size={34} />
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{
                      backgroundColor: 'var(--accent-gold-soft)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    {t.mulk.versesCount}
                  </span>
                </div>
                {mulkRead && (
                  <CheckCircle2
                    className="w-5 h-5 shrink-0"
                    style={{ color: 'var(--accent-gold)' }}
                  />
                )}
              </div>

              <div className="text-center space-y-2 py-2">
                <div
                  className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold)',
                  }}
                >
                  <BookOpen className="w-6 h-6" />
                </div>
                <h2
                  className="text-xl sm:text-2xl font-bold font-arabic-script"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t.mulk.surahTitle}
                </h2>
                <p
                  className="text-sm sm:text-base leading-relaxed max-w-md mx-auto"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t.mulk.referenceNote}
                </p>
              </div>

              <div
                className="rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-evidence)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t.mulk.referenceEvidence}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSleepTab('mulk')}
                  className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>{t.mulk.openSurahBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleMulkCompleteInFlow}
                  className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: mulkRead
                      ? 'var(--accent-gold-soft)'
                      : 'var(--bg-subtle)',
                    color: mulkRead
                      ? 'var(--accent-gold)'
                      : 'var(--text-primary)',
                    border: mulkRead
                      ? '1px solid var(--accent-gold)'
                      : '1px solid var(--border-color)',
                  }}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{mulkRead ? t.mulk.readCompleted : t.mulk.readDone}</span>
                </button>
              </div>
            </div>
          )}

          {currentItem && !currentItem.isSurahMulk && currentItem.is_quran_card && (
            <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
              <JawamiQuranCard
                item={currentItem}
                indexNumber={currentIndex + 1}
                riwayah={settings.quranRiwayah || 'warsh'}
                onChangeRiwayah={(next) =>
                  onUpdateSettings({ ...settings, quranRiwayah: next })
                }
                language={language}
                t={t}
                settings={settings}
                showCounter={showCounter}
                currentCount={currentCount}
                currentTarget={currentTarget}
                isCurrentDone={isCurrentDone}
                pulseKey={pulseKey}
                onCardTap={handleAdvanceFromCard}
                tapHintText={
                  isLastItem
                    ? isAutoExitSection
                      ? t.reader.tapToFinish
                      : null
                    : t.reader.tapToNext
                }
                onSwitchTarget={() => {
                  const nextTarget =
                    currentTarget === currentItem.count
                      ? currentItem.alt_count
                      : currentItem.count;
                  onToggleCustomTarget(currentItem.id, nextTarget);
                }}
                subGroupLabel={subGroupLabel}
              />
            </div>
          )}

          {currentItem && !currentItem.isSurahMulk && !currentItem.is_quran_card && (
            <div
              role="button"
              tabIndex={0}
              onClick={handleAdvanceFromCard}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  handleAdvanceFromCard();
                } else if (e.key === 'ArrowLeft') {
                  goToIndex(isRtl ? currentIndex + 1 : currentIndex - 1);
                } else if (e.key === 'ArrowRight') {
                  goToIndex(isRtl ? currentIndex - 1 : currentIndex + 1);
                }
              }}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="rounded-3xl p-4 sm:p-7 shadow-sm flex flex-col gap-5 outline-none select-none cursor-pointer transition-transform active:scale-[0.992]"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              {/* Card Top Meta Row */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <GoldenNumberBadge number={currentIndex + 1} size={34} />
                  {subGroupLabel && (
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {subGroupLabel}
                    </span>
                  )}
                </div>

                {showCounter && currentItem.alt_count && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextTarget =
                        currentTarget === currentItem.count
                          ? currentItem.alt_count
                          : currentItem.count;
                      onToggleCustomTarget(currentItem.id, nextTarget);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--accent-gold-soft)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    <Repeat className="w-3 h-3" />
                    <span>
                      {t.reader.switchCountTo}{' '}
                      {currentTarget === currentItem.count
                        ? currentItem.alt_count
                        : currentItem.count}
                    </span>
                  </button>
                )}
              </div>

              {/* Original Arabic Vocalized Text (Native Text Only) */}
              <div dir="rtl" className="text-right py-1">
                <p
                  className="font-arabic-script whitespace-pre-line font-normal break-words"
                  style={{
                    fontSize: `${settings.fontSize}px`,
                    color: 'var(--text-primary)',
                    lineHeight: 2.05,
                  }}
                >
                  {currentItem.arabic_text}
                </p>
              </div>

              {/* Non-Arabic Transliteration & Meaning */}
              {language !== 'ar' && (
                <div
                  className="space-y-2.5 pt-3 border-t"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  {settings.showTransliteration && currentItem.transliteration && (
                    <div>
                      <div
                        className="text-[11px] font-bold uppercase tracking-wider mb-0.5"
                        style={{ color: 'var(--accent-gold)' }}
                      >
                        {t.reader.transliterationLabel}
                      </div>
                      <p
                        className="text-sm italic leading-relaxed break-words"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {currentItem.transliteration}
                      </p>
                    </div>
                  )}
                  <div>
                    <div
                      className="text-[11px] font-bold uppercase tracking-wider mb-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t.reader.translationLabel}
                    </div>
                    <p
                      className="text-sm sm:text-base leading-relaxed whitespace-pre-line break-words"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {currentItem.translations?.[language] || currentItem.translations?.en}
                    </p>
                  </div>
                </div>
              )}

              {/* Prominent Repetition Count Below Dhikr Text */}
              <div className="flex justify-center">
                <span
                  className="inline-flex items-center justify-center text-center text-base sm:text-lg font-extrabold px-5 py-2 rounded-full"
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {currentTarget} {currentTarget === 1 ? t.reader.time : t.reader.times}
                  {currentItem.count_note && (
                    <>
                      {currentItem.count_note?.[language] || currentItem.count_note?.ar}
                    </>
                  )}
                </span>
              </div>

              {/* Sunnah Finger Counting Hint (shown ONLY when repetition count >= 33) */}
              {currentTarget >= 33 && (
                <div
                  className="flex items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 text-center"
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <Hand className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
                  <span className="text-xs font-bold leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {getFingerCountMessage(currentItem, language)}
                  </span>
                </div>
              )}

              {/* Small tap-to-advance / tap-to-finish reminder */}
              {showCounter && (!isLastItem || isAutoExitSection) && (
                <div className="text-center">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                    {isLastItem ? t.reader.tapToFinish : t.reader.tapToNext}
                  </span>
                </div>
              )}

              {/* Authentic Evidence Box — Always Visible at Bottom */}
              <div
                className="rounded-2xl p-3.5 sm:p-4 mt-1"
                style={{
                  backgroundColor: 'var(--bg-evidence)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
                  <span className="text-[11px] font-bold" style={{ color: 'var(--accent-gold)' }}>
                    {t.reader.evidenceLabel}
                  </span>
                </div>
                <p
                  className="text-xs sm:text-[13px] leading-relaxed break-words"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {currentItem.evidence?.[language] || currentItem.evidence?.ar}
                </p>
              </div>
            </div>
          )}

          {/* Bottom Prev / Next Controls */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => goToIndex(currentIndex - 1)}
              disabled={currentIndex === 0}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-bold transition-opacity disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
              }}
            >
              {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{t.reader.previous}</span>
            </button>

            <button
              type="button"
              onClick={handleAdvanceFromCard}
              disabled={isLastItem && !isAutoExitSection}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-bold transition-opacity disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
            >
              <span>
                {isLastItem && isAutoExitSection
                  ? language === 'ar'
                    ? 'إنهاء والعودة'
                    : language === 'fr'
                    ? 'Terminer'
                    : 'Finish'
                  : t.reader.next}
              </span>
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
