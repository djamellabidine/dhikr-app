import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

function vibrateNative(mode) {
  if (typeof window === 'undefined') return false;
  const plugin = window.Capacitor?.Plugins?.DhikrOverlay;
  if (plugin?.vibrate) {
    plugin.vibrate({ mode }).catch(() => {
      Haptics.vibrate({ duration: mode === 'complete' ? 36 : 20 }).catch(() => {});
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
      navigator.vibrate(18);
    } catch {
      // Ignore on unsupported devices
    }
  }
  Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}

export function triggerCompleteHaptic(enabled) {
  if (!enabled) return;
  if (vibrateNative('complete')) return;

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([26, 35, 36]);
    } catch {
      // Ignore on unsupported devices
    }
  }
  Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}
