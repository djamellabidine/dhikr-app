import React, { useId } from 'react';

export default function GoldenNumberBadge({ number, size = 32 }) {
  const raw = useId().replace(/:/g, '');
  const gradId = `num-gold-${raw}`;
  const softId = `num-soft-${raw}`;

  return (
    <span
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
      aria-label={String(number)}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className="w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5DDA0" />
            <stop offset="50%" stopColor="#C5A059" />
            <stop offset="100%" stopColor="#9A7228" />
          </linearGradient>
          <linearGradient id={softId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5DDA0" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#C5A059" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        {/* Outer modern rounded diamond */}
        <rect
          x="7"
          y="7"
          width="22"
          height="22"
          rx="5"
          transform="rotate(45 18 18)"
          fill={`url(#${softId})`}
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
        />
        {/* Inner square forming an 8-point modern Islamic star seal */}
        <rect
          x="7"
          y="7"
          width="22"
          height="22"
          rx="5"
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold tabular-nums leading-none"
        style={{ color: 'var(--accent-gold)' }}
      >
        {number}
      </span>
    </span>
  );
}
