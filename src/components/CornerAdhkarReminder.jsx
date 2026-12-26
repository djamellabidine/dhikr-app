import React from 'react';
import { X } from 'lucide-react';

export default function CornerAdhkarReminder({
  sectionKey,
  label,
  onOpenSection,
  onDismiss,
}) {
  if (!sectionKey || !label) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[55] flex items-center gap-2 pointer-events-auto floating-card-enter"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div
        className="relative flex items-center gap-2.5 rounded-full ps-2 pe-3.5 py-1.5 shadow-xl cursor-pointer transition-transform active:scale-95"
        style={{
          backgroundColor: '#FFFFFF',
          border: '2px solid #E2BD4A',
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.18)',
        }}
        onClick={() => onOpenSection(sectionKey)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenSection(sectionKey);
          }
        }}
      >
        <img
          src="/logo.jpg?v=2"
          alt={label}
          className="w-9 h-9 rounded-full object-cover shrink-0 border"
          style={{ borderColor: '#E2BD4A' }}
        />
        <span className="text-xs sm:text-sm font-extrabold whitespace-nowrap" style={{ color: '#0E3B33' }}>
          {label}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(sectionKey);
          }}
          aria-label="إزالة التذكير"
          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          style={{
            backgroundColor: '#F3F1EC',
            color: '#475569',
          }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
