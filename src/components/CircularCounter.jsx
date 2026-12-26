import React from 'react';
import { Check } from 'lucide-react';

export default function CircularCounter({
  current,
  target,
  isCompleted,
  pulseKey,
  size = 96,
  strokeWidth = 6,
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(current / Math.max(target, 1), 1);
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {pulseKey > 0 && (
        <span
          key={pulseKey}
          className="tap-pulse absolute inset-0 rounded-full border-2 pointer-events-none"
          style={{ borderColor: 'var(--accent-gold)' }}
        />
      )}
      <svg
        width={size}
        height={size}
        className="-rotate-90 transform"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isCompleted ? 'var(--accent-gold)' : 'var(--accent-primary)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 140ms ease-out, stroke 200ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {isCompleted ? (
          <div className="flex flex-col items-center">
            <Check
              className="w-7 h-7"
              style={{ color: 'var(--accent-gold)' }}
              strokeWidth={2.75}
            />
            <span
              className="text-[11px] font-bold mt-0.5"
              style={{ color: 'var(--accent-gold)' }}
            >
              {target}/{target}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center leading-tight">
            <span
              className="text-2xl font-extrabold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {current}
            </span>
            <span
              className="text-[11px] font-semibold tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              / {target}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
