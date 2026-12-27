import React, { useEffect, useRef, useState } from 'react';

export default function GreetingSplash({ onComplete, t }) {
  const [fading, setFading] = useState(false);
  const completedRef = useRef(false);

  const handleContinue = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFading(true);
    setTimeout(() => {
      onComplete();
    }, 350);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      handleContinue();
    }, 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      onClick={handleContinue}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleContinue();
      }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 text-center cursor-pointer transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at top center, #145046 0%, #0E3B33 48%, #061C18 100%)',
      }}
    >
      {/* Subtle geometric golden frame lines */}
      <div
        className="w-full max-w-lg rounded-3xl p-8 sm:p-12 flex flex-col items-center gap-6"
        style={{
          border: '1px solid rgba(212, 175, 106, 0.32)',
          backgroundColor: 'rgba(6, 28, 24, 0.38)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div
          className="p-1.5 rounded-3xl shadow-xl"
          style={{
            background: 'linear-gradient(135deg, rgba(212,175,106,0.45), rgba(212,175,106,0.1))',
          }}
        >
          <img
            src="/logo.jpg?v=2"
            alt={t.appName}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover"
          />
        </div>

        {/* Golden divider */}
        <div className="flex items-center gap-3 w-40">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF6A]" />
          <span className="w-2 h-2 rotate-45 bg-[#D4AF6A] inline-block" />
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF6A]" />
        </div>

        {/* Graceful Naskh Islamic Greeting (slender normal weight, no diacritics) */}
        <h1
          dir="rtl"
          className="font-arabic-script text-3xl sm:text-5xl font-normal tracking-normal text-[#FAF7F0]"
          style={{
            lineHeight: 2.0,
            textShadow: '0 2px 16px rgba(212, 175, 106, 0.25)',
          }}
        >
          السلام عليكم ورحمة الله وبركاته
        </h1>

        <p className="text-xs sm:text-sm font-medium text-[#E5C687]/90">
          {t.splash.welcomeSub}
        </p>

        <span
          className="mt-2 px-4 py-1.5 rounded-full text-xs font-semibold text-[#FAF7F0]/85"
          style={{
            backgroundColor: 'rgba(212, 175, 106, 0.14)',
            border: '1px solid rgba(212, 175, 106, 0.3)',
          }}
        >
          {t.splash.tapToEnter}
        </span>
      </div>
    </div>
  );
}
