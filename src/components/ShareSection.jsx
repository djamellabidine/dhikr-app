import React, { useState } from 'react';
import { Share2, Copy, Check, ExternalLink, Smartphone, Globe, Download } from 'lucide-react';

const FALLBACK_PUBLIC_URL = 'https://dhikr-app-ten.vercel.app';
const ANDROID_APK_URL = 'https://github.com/djamellabidine/dhikr-app/releases/latest/download/dhikr-app.apk';

function getPublicDownloadUrl() {
  if (typeof window !== 'undefined') {
    const origin = window.location.origin || '';
    if (
      origin.startsWith('https://') &&
      !origin.includes('localhost') &&
      !origin.includes('127.0.0.1')
    ) {
      return origin;
    }
  }
  return FALLBACK_PUBLIC_URL;
}

export default function ShareSection({ t }) {
  const [copied, setCopied] = useState(false);
  const downloadUrl = getPublicDownloadUrl();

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

  const handleNativeShare = async () => {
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
      href: `https://wa.me/?text=${encodeURIComponent(shareMessage)}`,
    },
    {
      name: 'Telegram',
      bg: '#0284C7',
      href: `https://t.me/share/url?url=${encodeURIComponent(downloadUrl)}&text=${encodeURIComponent(
        t.shareSection.shareText
      )}`,
    },
    {
      name: 'X',
      bg: '#0F172A',
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        t.shareSection.shareText
      )}&url=${encodeURIComponent(downloadUrl)}`,
    },
    {
      name: 'Facebook',
      bg: '#1D4ED8',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(downloadUrl)}`,
    },
  ];

  return (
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
          onClick={handleNativeShare}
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

      {/* Android APK & iPhone Shortcut Download Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <a
          href={ANDROID_APK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold text-white shadow-xs transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{t.shareSection.androidApkBtn}</span>
        </a>

        <a
          href="/dhikr-ios.mobileconfig"
          download="dhikr-ios.mobileconfig"
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--accent-gold-soft)',
            color: 'var(--accent-gold)',
            border: '1px solid var(--accent-gold)',
          }}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{t.shareSection.iosShortcutBtn}</span>
        </a>
      </div>

      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        {t.shareSection.iosHint}
      </p>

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
              backgroundColor: copied ? '#16A34A' : 'var(--accent-gold)',
              color: copied ? '#FFFFFF' : '#0B141A',
            }}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t.shareSection.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{t.shareSection.copyBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
