import React, { useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Languages,
  CheckCircle2,
  Minus,
  Plus,
} from 'lucide-react';
import surahMulk from '../data/surah_mulk.json';
import JawamiQuranCard from './JawamiQuranCard';

function toArabicDigits(num) {
  return String(num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
}

export default function SurahMulkReader({
  language,
  t,
  settings,
  onUpdateSettings,
  mulkRead,
  onToggleMulkRead,
  onFinishMulk,
  onBack,
  embedded = false,
}) {
  const isRtl = language === 'ar';
  const riwayah = settings.quranRiwayah || 'warsh';
  const setRiwayah = (next) =>
    onUpdateSettings({ ...settings, quranRiwayah: next });
  const showMeaning = language !== 'ar' && settings.showSurahTranslation;

  const mulkCardItem = useMemo(() => {
    const warshBody = surahMulk.ayahs
      .map((ayah) => `${ayah.warsh} ۝${toArabicDigits(ayah.number)}`)
      .join(' ');
    const hafsBody = surahMulk.ayahs
      .map((ayah) => `${ayah.ar} ۝${toArabicDigits(ayah.number)}`)
      .join(' ');

    return {
      id: 'surah-al-mulk',
      is_quran_card: true,
      card_title: {
        ar: 'من آيات القرآن • سورة الملك',
        en: 'Surah Al-Mulk (The Sovereignty)',
        fr: 'Sourate Al-Mulk (La Royauté)',
      },
      warsh_text: `أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ\n${surahMulk.basmalah_warsh}\n﴿${warshBody}﴾`,
      arabic_text: `أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ\n${surahMulk.basmalah}\n﴿${hafsBody}﴾`,
      translations: {
        en: surahMulk.ayahs.map((a) => `${a.number}. ${a.en}`).join('\n'),
        fr: surahMulk.ayahs.map((a) => `${a.number}. ${a.fr}`).join('\n'),
      },
      evidence: surahMulk.evidence,
    };
  }, []);

  const content = (
    <div className="space-y-4">
      {embedded && language !== 'ar' && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                showSurahTranslation: !settings.showSurahTranslation,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: showMeaning ? 'var(--accent-gold-soft)' : 'var(--bg-card)',
              color: showMeaning ? 'var(--accent-gold)' : 'var(--text-secondary)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{showMeaning ? t.mulk.hideTranslation : t.mulk.showTranslation}</span>
          </button>
        </div>
      )}

      {/* Render Surah Al-Mulk in exact same JawamiQuranCard style as the other Ayat */}
      <JawamiQuranCard
        item={
          language === 'ar' || showMeaning
            ? mulkCardItem
            : { ...mulkCardItem, translations: undefined }
        }
        indexNumber={67}
        riwayah={riwayah}
        onChangeRiwayah={setRiwayah}
        language={language}
        t={t}
        settings={settings}
        showCounter={false}
        currentTarget={1}
        isCurrentDone={mulkRead}
        onCardTap={onFinishMulk || undefined}
        subGroupLabel={t.mulk.versesCount}
      />

      {/* Next / Complete Button */}
      <div className="flex flex-col items-center gap-2">
        {onFinishMulk ? (
          <button
            type="button"
            onClick={onFinishMulk}
            className="w-full sm:w-auto min-w-[220px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-all cursor-pointer shadow-sm"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
          >
            <span>{t.reader.next}</span>
            {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleMulkRead}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer"
            style={{
              backgroundColor: mulkRead ? 'var(--accent-gold-soft)' : 'var(--accent-primary)',
              color: mulkRead ? 'var(--accent-gold)' : '#FFFFFF',
              border: mulkRead ? '1px solid var(--accent-gold)' : '1px solid transparent',
            }}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{mulkRead ? t.mulk.readCompleted : t.mulk.readDone}</span>
          </button>
        )}
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pb-12 pt-3 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-color)',
          }}
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span>{t.back}</span>
        </button>

        <div className="text-center">
          <h1 className="text-base sm:text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            {surahMulk.title[language] || surahMulk.title.ar}
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {t.mulk.versesCount}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                fontSize: Math.max(18, settings.fontSize - 2),
              })
            }
            aria-label="Decrease font size"
            className="p-2 rounded-xl cursor-pointer"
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
            className="p-2 rounded-xl cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Plus className="w-4 h-4" />
          </button>
          {language !== 'ar' && (
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  showSurahTranslation: !settings.showSurahTranslation,
                })
              }
              title={showMeaning ? t.mulk.hideTranslation : t.mulk.showTranslation}
              className="p-2 rounded-xl cursor-pointer"
              style={{
                backgroundColor: showMeaning ? 'var(--accent-gold-soft)' : 'var(--bg-card)',
                color: showMeaning ? 'var(--accent-gold)' : 'var(--text-muted)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Languages className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {content}
    </div>
  );
}
