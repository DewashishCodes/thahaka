/** Keeps the screen on while recording. Re-acquires after the tab becomes visible (browsers drop it when hidden). */
export function holdWakeLock(): () => void {
  let lock: WakeLockSentinel | null = null;
  let released = false;
  const acquire = () => {
    if (released || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    navigator.wakeLock
      .request('screen')
      .then((l) => (released ? void l.release() : (lock = l)))
      .catch(() => {}); // denied (battery saver, unsupported): recording still works
  };
  document.addEventListener('visibilitychange', acquire);
  acquire();
  return () => {
    released = true;
    document.removeEventListener('visibilitychange', acquire);
    void lock?.release();
  };
}
