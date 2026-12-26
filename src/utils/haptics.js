export function triggerTapHaptic(enabled) {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(12);
    } catch {
      // Ignore on unsupported devices
    }
  }
}

export function triggerCompleteHaptic(enabled) {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([25, 45, 40]);
    } catch {
      // Ignore on unsupported devices
    }
  }
}
