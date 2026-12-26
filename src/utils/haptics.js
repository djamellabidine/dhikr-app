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
  if (vibrateNative('tap')) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(20);
    } catch {
      // Ignore on unsupported devices
    }
  }
}

export function triggerCompleteHaptic(enabled) {
  if (!enabled) return;
  if (vibrateNative('complete')) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([30, 45, 50]);
    } catch {
      // Ignore on unsupported devices
    }
  }
}
