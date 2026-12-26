import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Languages,
  CheckCircle2,
  Minus,
  Plus,
} from 'lucide-react';
import surahMulk from '../data/surah_mulk.json';

function toArabicDigits(num) {
  return String(num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
}

const GHUNNAH_MADD_WORDS = new Set([
  'مِن', 'طِبَاقًا', 'يَنقَلِبِ', 'السَّمَاءَ', 'رُجُومًا', 'جَاءَنَا', 'فَوْجٌ', 'ضَلَٰلٍ',
  'فَسُحْقًا', 'إِنَّ', 'لَهُم', 'مَّغْفِرَةٌ', 'إِنَّهُۥ', 'ءَا۬مِنتُم', 'مَّن', 'حَاصِبًا',
  'صَٰفَّٰتٍ', 'أَمَّنْ', 'جُندٌ', 'يَنصُرُكُم', 'لَّجُّوا', 'مُكِبًّا', 'صِرَٰطٍ', 'أَنشَأَكُمْ',
  'قَلِيلًا', 'مَّا', 'تَشْكُرُونَ', 'تُحْشَرُونَ', 'كُنتُمْ', 'صَٰدِقِينَ', 'اِنَّمَا', 'نَذِيرٌ',
  'زُلْفَةً', 'أَرَا۬يْتُمُۥ', 'اَرَا۬يْتُمُۥ', 'مَّعِينٍ', 'خَلْقِ', 'وَأَعْتَدْنَا', 'فَوْقَهُمْ', 'وَيَقْبِضْنَ',
  'مُّبِينٍ', 'السَّعِيرِ', 'قَدِيرٌ', 'الْغَفُورُ', 'فُطُورٍ', 'حَسِيرٌ',
  'الْمَصِيرُ', 'تَفُورُ', 'كَبِيرٍ', 'الصُّدُورِ', 'الْخَبِيرُ', 'النُّشُورُ', 'تَمُورُ',
  'نَكِيرِ', 'بَصِيرٌ', 'غُرُورٍ', 'وَنُفُورٍ', 'مُّسْتَقِيمٍ', 'تَدَّعُونَ',
]);

const TAFKHIM_WORDS = new Set([
  'تَبَٰرَكَ', 'خَلَقَ', 'تَرَىٰ', 'الرَّحْمَٰنِ', 'فَارْجِعِ', 'الْبَصَرَ',
  'قُلْ', 'قُلِ', 'قُلَ', 'أُلْقُوا', 'خَزَنَتُهَا', 'أَصْحَٰبِ',
  'ذَرَأَكُمْ', 'الَارْضَ', 'الَارْضِ', 'أَصْبَحَ', 'غَوْرًا', 'الطَّيْرِ', 'رِزْقِهِۦ', 'يَرْزُقُكُمُۥ',
]);

const SILENT_WORDS = new Set([
  'اِلَيْكَ', 'اَنتُمُۥ', 'اِلَى', 'اَمْسَكَ', 'اَهْلَكَنِيَ', 'اَلِيمٍ', 'اَصْبَحَ',
  'اَمِنتُم', 'ارْجِعِ', 'اجْهَرُوا', 'لِيَبْلُوَكُمُۥ', 'أَيُّكُمُۥ', 'قَوْلَكُمُۥ',
]);

function AyahRosette({ number }) {
  return (
    <span
      className="inline-flex items-center justify-center relative w-8 h-8 sm:w-9 sm:h-9 mx-1 align-middle select-none"
      aria-label={`آية ${toArabicDigits(number)}`}
    >
      <svg viewBox="0 0 36 36" fill="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <circle cx="18" cy="18" r="14.5" fill="#F5E9CE" stroke="#8D662A" strokeWidth="1.4" />
        <circle cx="18" cy="18" r="11" stroke="#B58B43" strokeWidth="0.9" />
        <path
          d="M18 1.5 L20.5 5.2 L15.5 5.2 Z M18 34.5 L20.5 30.8 L15.5 30.8 Z M1.5 18 L5.2 20.5 L5.2 15.5 Z M34.5 18 L30.8 20.5 L30.8 15.5 Z"
          fill="#8D662A"
        />
      </svg>
      <span
        className="relative z-10 font-arabic-script font-bold text-[12px] sm:text-[13px] leading-none pt-0.5"
        style={{ color: '#5C3D14' }}
      >
        {toArabicDigits(number)}
      </span>
    </span>
  );
}

function renderWarshAyahTokens(text) {
  const tokens = text.split(' ');
  const nodes = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token === 'ۚ' || token === 'ۖ') {
      const prev = nodes.pop();
      nodes.push(
        <React.Fragment key={`stop-${i}`}>
          {prev}
          {'\u00A0'}
          <span style={{ color: '#7A5826' }}>{token}</span>
        </React.Fragment>
      );
      continue;
    }

    let color;
    if (GHUNNAH_MADD_WORDS.has(token)) color = '#8B1E24';
    else if (TAFKHIM_WORDS.has(token)) color = '#7D4829';
    else if (SILENT_WORDS.has(token)) color = '#7C776F';

    nodes.push(
      color ? (
        <span key={`tok-${i}`} style={{ color }}>
          {token}
        </span>
      ) : (
        <React.Fragment key={`tok-${i}`}>{token}</React.Fragment>
      )
    );
  }

  return nodes.map((node, idx) => (
    <React.Fragment key={`sep-${idx}`}>
      {idx > 0 ? ' ' : null}
      {node}
    </React.Fragment>
  ));
}

export default function SurahMulkReader({
  language,
  t,
  settings,
  onUpdateSettings,
  mulkRead,
  onToggleMulkRead,
  onBack,
  embedded = false,
}) {
  const isRtl = language === 'ar';
  const riwayah = settings.quranRiwayah || 'warsh';
  const setRiwayah = (next) =>
    onUpdateSettings({ ...settings, quranRiwayah: next });
  const showMeaning = language !== 'ar' && settings.showSurahTranslation;

  const content = (
    <div className="space-y-4">
      {/* External Bar (kept outside the pure Mushaf sheet so the Mushaf itself stays clutter-free) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-xl p-1 gap-1"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => setRiwayah('warsh')}
            className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
            style={{
              backgroundColor: riwayah === 'warsh' ? 'var(--accent-primary)' : 'transparent',
              color: riwayah === 'warsh' ? '#FFFFFF' : 'var(--text-secondary)',
            }}
          >
            {language === 'ar' ? 'ورش عن نافع' : 'Warsh'}
          </button>
          <button
            type="button"
            onClick={() => setRiwayah('hafs')}
            className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
            style={{
              backgroundColor: riwayah === 'hafs' ? 'var(--accent-primary)' : 'transparent',
              color: riwayah === 'hafs' ? '#FFFFFF' : 'var(--text-secondary)',
            }}
          >
            {language === 'ar' ? 'حفص عن عاصم' : 'Hafs'}
          </button>
        </div>

        {embedded && language !== 'ar' && (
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
        )}
      </div>

      {/* Pure Mushaf Sheet (#FDF9F1 warm cream paper, golden-brown border, zero UI buttons/icons inside) */}
      {!showMeaning ? (
        <div
          className="rounded-lg p-2 sm:p-4 shadow-md"
          style={{
            background: 'radial-gradient(circle at 50% 35%, #FFFDF8 0%, #FDF9F1 68%, #F8F1E2 100%)',
          }}
        >
          <div
            className="p-1.5"
            style={{
              border: '2.5px solid #8D662A',
              backgroundColor: '#FDF9F1',
              boxShadow: 'inset 0 0 0 1px rgba(141, 102, 42, 0.28)',
            }}
          >
            <div
              className="relative px-4 sm:px-8 pt-5 pb-6"
              style={{
                border: '1.5px solid #B58B43',
                background: 'linear-gradient(180deg, rgba(255, 253, 247, 0.9) 0%, #FDF9F1 100%)',
              }}
            >
              {/* Classical Surah Title Cartouche */}
              <div className="flex justify-center mb-2.5">
                <div className="relative w-full h-[74px] sm:h-[84px] flex items-center justify-center">
                  <svg
                    className="absolute inset-0 w-full h-full"
                    viewBox="0 0 780 86"
                    preserveAspectRatio="none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="mushafGoldFill" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#EBD7AD" stopOpacity="0.55" />
                        <stop offset="50%" stopColor="#F7EBD1" stopOpacity="0.88" />
                        <stop offset="100%" stopColor="#EBD7AD" stopOpacity="0.55" />
                      </linearGradient>
                    </defs>
                    <rect x="4" y="6" width="772" height="74" rx="10" fill="url(#mushafGoldFill)" stroke="#8D662A" strokeWidth="1.8" />
                    <rect x="10" y="12" width="760" height="62" rx="7" stroke="#B58B43" strokeWidth="1.1" />
                    <path d="M26 43 C44 22, 74 22, 92 43 C74 64, 44 64, 26 43 Z" fill="#E6CE9D" stroke="#8D662A" strokeWidth="1.3" />
                    <circle cx="59" cy="43" r="8" fill="none" stroke="#8D662A" strokeWidth="1.2" />
                    <circle cx="59" cy="43" r="3" fill="#8D662A" />
                    <path d="M754 43 C736 22, 706 22, 688 43 C706 64, 736 64, 754 43 Z" fill="#E6CE9D" stroke="#8D662A" strokeWidth="1.3" />
                    <circle cx="721" cy="43" r="8" fill="none" stroke="#8D662A" strokeWidth="1.2" />
                    <circle cx="721" cy="43" r="3" fill="#8D662A" />
                    <path
                      d="M230 11 H550 C570 11, 586 24, 598 43 C586 62, 570 75, 550 75 H230 C210 75, 194 62, 182 43 C194 24, 210 11, 230 11 Z"
                      fill="#FDF9F1"
                      stroke="#8D662A"
                      strokeWidth="1.6"
                    />
                  </svg>
                  <h2
                    dir="rtl"
                    className="relative z-10 font-arabic-script font-bold text-xl sm:text-[27px] leading-tight pt-0.5"
                    style={{ color: '#4E3411' }}
                  >
                    سُورَةُ الْمُلْكِ
                  </h2>
                </div>
              </div>

              {/* Basmalah */}
              <div dir="rtl" className="text-center my-2 sm:my-3">
                <p
                  className="font-quran text-xl sm:text-[25px]"
                  style={{ color: '#2B1F12', lineHeight: 1.85 }}
                >
                  {riwayah === 'warsh' ? surahMulk.basmalah_warsh : surahMulk.basmalah}
                </p>
              </div>

              {/* Continuous Mushaf Body */}
              <div dir="rtl" className="px-1" style={{ textAlign: 'justify', textAlignLast: 'center' }}>
                <p
                  className="font-quran break-words"
                  style={{
                    fontSize: `${settings.fontSize}px`,
                    color: '#1A1613',
                    lineHeight: 2.28,
                    wordSpacing: '1.5px',
                  }}
                >
                  {surahMulk.ayahs.map((ayah) => (
                    <React.Fragment key={ayah.number}>
                      {riwayah === 'warsh' ? renderWarshAyahTokens(ayah.warsh) : ayah.ar}
                      {'\u00A0'}
                      <AyahRosette number={ayah.number} />{' '}
                    </React.Fragment>
                  ))}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="rounded-3xl p-4 sm:p-7 shadow-sm divide-y"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          {surahMulk.ayahs.map((ayah) => (
            <div
              key={ayah.number}
              className="py-4 first:pt-0 last:pb-0 flex flex-col gap-2"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p
                dir="rtl"
                className="font-quran text-right break-words"
                style={{
                  fontSize: `${settings.fontSize}px`,
                  color: 'var(--text-primary)',
                  lineHeight: 2.05,
                }}
              >
                {riwayah === 'warsh' ? ayah.warsh : ayah.ar}{' '}
                <span style={{ color: 'var(--accent-gold)' }}>
                  ﴿{toArabicDigits(ayah.number)}﴾
                </span>
              </p>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <span className="font-bold mr-1.5" style={{ color: 'var(--accent-gold)' }}>
                  {ayah.number}.
                </span>
                {ayah[language] || ayah.en}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Evidence Box below the Mushaf sheet */}
      <div
        className="rounded-2xl p-3.5 sm:p-4"
        style={{
          backgroundColor: 'var(--bg-evidence)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div className="flex items-center gap-1.5 mb-1">
          <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
          <span className="text-xs font-bold" style={{ color: 'var(--accent-gold)' }}>
            {t.reader.evidenceLabel}
          </span>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {surahMulk.evidence[language] || surahMulk.evidence.ar}
        </p>
      </div>

      {/* Mark Read Today Button */}
      <div className="flex justify-center">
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
