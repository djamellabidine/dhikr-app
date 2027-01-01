import React, { useEffect, useState } from 'react';
import { Bell, Layers, ShieldCheck, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import {
  checkOverlayPermissionsStatus,
  isNativeAndroid,
  requestBatteryOptimizationExemption,
  requestSystemNotificationPermission,
  requestSystemOverlayPermission,
} from '../utils/overlayBridge';

export default function PermissionsGateModal({
  isOpen,
  t,
  onConfirmed,
}) {
  const [status, setStatus] = useState({
    platform: 'web',
    notifications: 'default',
    overlay: 'prompt',
    batteryIgnored: false,
    overlaySupported: false,
  });
  const [attemptedGrant, setAttemptedGrant] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const sync = () => {
      checkOverlayPermissionsStatus().then((res) => {
        if (!cancelled) setStatus(res);
      });
    };
    sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isAndroid = isNativeAndroid();
  const notifGranted = status.notifications === 'granted';
  const notifDeniedOrBlocked =
    status.notifications === 'denied' || status.notifications === 'unsupported';

  const allRequiredSatisfied = isAndroid
    ? notifGranted && status.overlay === 'granted' && Boolean(status.batteryIgnored)
    : notifGranted || (attemptedGrant && notifDeniedOrBlocked);

  const handleGrantNotifications = async () => {
    setAttemptedGrant(true);
    const updated = await requestSystemNotificationPermission();
    setStatus(updated);
  };

  const handleGrantOverlay = async () => {
    setAttemptedGrant(true);
    const updated = await requestSystemOverlayPermission();
    setStatus(updated);
  };

  const handleActivateAll = async () => {
    setAttemptedGrant(true);
    let latest = await requestSystemNotificationPermission();
    if (isAndroid) {
      if (latest.overlay !== 'granted') {
        latest = await requestSystemOverlayPermission();
      }
      if (!latest.batteryIgnored) {
        latest = await requestBatteryOptimizationExemption();
      }
    }
    latest = await checkOverlayPermissionsStatus();
    setStatus(latest);
    if (
      latest.notifications === 'granted' &&
      (!isAndroid || (latest.overlay === 'granted' && Boolean(latest.batteryIgnored)))
    ) {
      onConfirmed();
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4 my-auto"
        style={{
          backgroundColor: 'var(--bg-card)',
          color: 'var(--text-primary)',
          border: '1.5px solid var(--accent-gold)',
        }}
      >
        {/* Header */}
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold)',
            }}
          >
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold">{t.permissionsGate.title}</h2>
            <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t.permissionsGate.description}
            </p>
          </div>
        </div>

        {/* Permission Checkboxes / Rows */}
        <div className="space-y-2.5">
          {/* 1. Notification permission */}
          <div
            className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-evidence)',
              border: notifGranted
                ? '1px solid #16A34A'
                : '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Bell
                className="w-5 h-5 shrink-0 mt-0.5"
                style={{ color: notifGranted ? '#16A34A' : 'var(--accent-gold)' }}
              />
              <div className="min-w-0">
                <div className="text-sm font-bold">{t.permissionsGate.notifTitle}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {t.permissionsGate.notifDesc}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGrantNotifications}
              className="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
              style={{
                backgroundColor: notifGranted ? 'rgba(22, 163, 74, 0.14)' : 'var(--accent-primary)',
                color: notifGranted ? '#16A34A' : '#FFFFFF',
              }}
            >
              {notifGranted ? t.permissionsGate.granted : t.permissionsGate.grantBtn}
            </button>
          </div>

          {/* 2. Overlay over other apps permission */}
          <div
            className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-evidence)',
              border:
                isAndroid && status.overlay === 'granted'
                  ? '1px solid #16A34A'
                  : '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Layers
                className="w-5 h-5 shrink-0 mt-0.5"
                style={{
                  color:
                    isAndroid && status.overlay === 'granted'
                      ? '#16A34A'
                      : 'var(--accent-gold)',
                }}
              />
              <div className="min-w-0">
                <div className="text-sm font-bold">{t.permissionsGate.overlayTitle}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {isAndroid
                    ? t.permissionsGate.overlayDescAndroid
                    : t.permissionsGate.overlayDescWeb}
                </div>
              </div>
            </div>
            {isAndroid ? (
              <button
                type="button"
                onClick={handleGrantOverlay}
                className="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                style={{
                  backgroundColor:
                    status.overlay === 'granted'
                      ? 'rgba(22, 163, 74, 0.14)'
                      : 'var(--accent-primary)',
                  color: status.overlay === 'granted' ? '#16A34A' : '#FFFFFF',
                }}
              >
                {status.overlay === 'granted'
                  ? t.permissionsGate.granted
                  : t.permissionsGate.openSettingsBtn}
              </button>
            ) : (
              <span
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0"
                style={{
                  backgroundColor: 'var(--accent-gold-soft)',
                  color: 'var(--accent-gold)',
                }}
              >
                {t.permissionsGate.automatic}
              </span>
            )}
          </div>

          {/* 3. Background / Battery optimization exemption on Android */}
          {isAndroid && (
            <div
              className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--bg-evidence)',
                border: status.batteryIgnored
                  ? '1px solid #16A34A'
                  : '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <ShieldCheck
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{
                    color: status.batteryIgnored ? '#16A34A' : 'var(--accent-gold)',
                  }}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold">استمرار الإشعارات في الخلفية</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    استثناء التطبيق من قيود البطارية لتصل الإشعارات حتى بعد إغلاق التطبيق من الذاكرة.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const updated = await requestBatteryOptimizationExemption();
                  setStatus(updated);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                style={{
                  backgroundColor: status.batteryIgnored
                    ? 'rgba(22, 163, 74, 0.14)'
                    : 'var(--accent-primary)',
                  color: status.batteryIgnored ? '#16A34A' : '#FFFFFF',
                }}
              >
                {status.batteryIgnored ? t.permissionsGate.granted : t.permissionsGate.openSettingsBtn}
              </button>
            </div>
          )}
        </div>

        {/* Warning if user clicked & permissions are still incomplete */}
        {attemptedGrant && !allRequiredSatisfied && (
          <div
            className="rounded-xl p-3 flex items-start gap-2 text-xs"
            style={{
              backgroundColor: 'rgba(217, 119, 6, 0.12)',
              color: 'var(--text-secondary)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
            <span>
              {isAndroid
                ? t.permissionsGate.androidMandatoryHint
                : t.permissionsGate.browserBlockedHint}
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleActivateAll}
            className="flex-1 py-3 px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t.permissionsGate.activateNowBtn}</span>
          </button>

          {allRequiredSatisfied && (
            <button
              type="button"
              onClick={onConfirmed}
              className="py-3 px-5 rounded-2xl text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-gold)',
                color: '#0B141A',
              }}
            >
              <span>{t.permissionsGate.continueBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
