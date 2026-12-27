import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

function vibrateNative(mode) {
  if (typeof window === 'undefined') return false;
  const plugin = window.Capacitor?.Plugins?.DhikrOverlay;
  if (plugin?.vibrate) {
    plugin.vibrate({ mode }).catch(() => {
      Haptics.vibrate({ duration: mode === 'complete' ? 110 : 60 }).catch(() => {});
    });
    return true;
  }
  return false;
}

export function triggerTapHaptic(enabled) {
  if (!enabled) return;
  if (vibrateNative('tap')) return;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(40);
    } catch {
      // Ignore on unsupported devices
    }
  }
  Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
}

export function triggerCompleteHaptic(enabled) {
  if (!enabled) return;
  if (vibrateNative('complete')) return;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([55, 45, 75]);
    } catch {
      // Ignore on unsupported devices
    }
  }
  Haptics.notification({ type: NotificationType.Success }).catch(() => {});
}
