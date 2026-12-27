import React, { useState } from 'react';
import {
  Share2,
  Copy,
  Check,
  ExternalLink,
  Smartphone,
  Globe,
  X,
  MessageCircle,
  Send,
  Mail,
  MessageSquare,
} from 'lucide-react';

const DOWNLOAD_PAGE_URL = 'https://dhikr-download.vercel.app';

export default function ShareSection({ t }) {
  const [copied, setCopied] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const downloadUrl = DOWNLOAD_PAGE_URL;

  const shareMessage = `${t.shareSection.shareText}\n${downloadUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(downloadUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = downloadUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSystemShare = async () => {
    const nativePlugin =
      typeof window !== 'undefined' ? window.Capacitor?.Plugins?.DhikrOverlay : null;
    if (nativePlugin?.shareText) {
      try {
        await nativePlugin.shareText({
          title: t.appName,
          text: shareMessage,
        });
        return;
      } catch {
        // Fallback below
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({
          title: t.appName,
          text: t.shareSection.shareText,
          url: downloadUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    handleCopy();
  };

  const socialLinks = [
    {
      name: 'WhatsApp',
      bg: '#15803D',
      Icon: MessageCircle,
      href: `https://wa.me/?text=${encodeURIComponent(shareMessage)}`,
    },
    {
      name: 'Telegram',
      bg: '#0284C7',
      Icon: Send,
      href: `https://t.me/share/url?url=${encodeURIComponent(downloadUrl)}&text=${encodeURIComponent(
        t.shareSection.shareText
      )}`,
    },
    {
      name: 'X',
      bg: '#0F172A',
      Icon: ExternalLink,
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        t.shareSection.shareText
      )}&url=${encodeURIComponent(downloadUrl)}`,
    },
    {
      name: 'Facebook',
      bg: '#1D4ED8',
      Icon: ExternalLink,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(downloadUrl)}`,
    },
  ];

  const modalShareApps = [
    ...socialLinks,
    {
      name: 'SMS',
      bg: '#0D9488',
      Icon: MessageSquare,
      href: `sms:?body=${encodeURIComponent(shareMessage)}`,
    },
    {
      name: 'Email',
      bg: '#7C3AED',
      Icon: Mail,
      href: `mailto:?subject=${encodeURIComponent(t.appName)}&body=${encodeURIComponent(shareMessage)}`,
    },
  ];

  return (
    <>
      <section
        className="rounded-3xl p-4 sm:p-6 shadow-sm space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {t.shareSection.title}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t.shareSection.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t.shareSection.shareBtn}</span>
          </button>
        </div>

        {/* Social Media Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {socialLinks.map((item) => (
            <a
              key={item.name}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs font-bold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: item.bg }}
            >
              <span>{item.name}</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
          ))}
        </div>

        {/* Copy Website Download Link */}
        <div
          className="rounded-2xl p-3 space-y-2"
          style={{
            backgroundColor: 'var(--bg-evidence)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <Globe className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
              {t.shareSection.downloadLinkLabel}
            </span>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              <Smartphone className="w-3 h-3" />
              Web • Android • iOS
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              dir="ltr"
              className="flex-1 px-3 py-2 rounded-xl text-xs font-mono truncate select-all"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
              }}
            >
              {downloadUrl}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0 transition-colors"
              style={{
                backgroundColor: copied ? 'var(--accent-gold)' : 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.shareSection.copiedBtn : t.shareSection.copyBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Share Apps Sheet / Modal */}
      {isShareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setIsShareModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.jpg?v=2"
                  alt={t.appName}
                  className="w-9 h-9 rounded-xl object-cover border"
                  style={{ borderColor: 'var(--accent-gold)' }}
                />
                <div>
                  <h3 className="text-base font-extrabold">{t.shareSection.title}</h3>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {t.shareSection.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="p-2 rounded-xl cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {modalShareApps.map((app) => {
                const AppIcon = app.Icon;
                return (
                  <a
                    key={app.name}
                    href={app.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl text-xs font-bold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: app.bg }}
                  >
                    <AppIcon className="w-5 h-5" />
                    <span>{app.name}</span>
                  </a>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSystemShare}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
              >
                <Share2 className="w-4 h-4" />
                <span>تطبيقات الجهاز الأخرى</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-2xl text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? t.shareSection.copiedBtn : t.shareSection.copyBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
