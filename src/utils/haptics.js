import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

function vibrateNative(mode) {
  if (typeof window === 'undefined') return false;
  const plugin = window.Capacitor?.Plugins?.DhikrOverlay;
  if (plugin?.vibrate) {
    plugin.vibrate({ mode }).catch(() => {});
    return true;
  }
  return false;
}

export function triggerTapHaptic(enabled) {
  if (!enabled) return;
  vibrateNative('tap');
  Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(28);
    } catch {
      // Ignore on unsupported devices
    }
  }
}

export function triggerCompleteHaptic(enabled) {
  if (!enabled) return;
  vibrateNative('complete');
  Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([40, 50, 60]);
    } catch {
      // Ignore on unsupported devices
    }
  }
}
