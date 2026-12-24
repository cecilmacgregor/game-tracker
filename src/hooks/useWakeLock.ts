import { useEffect, useRef, useState } from 'react';

export function useWakeLock(shouldLock: boolean): {
  isSupported: boolean;
  isActive: boolean;
} {
  const isSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    if (!isSupported) return;

    let cancelled = false;

    const release = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current) {
        try {
          await current.release();
        } catch {
          // Ignore already-released sentinel
        }
      }
      if (!cancelled) setIsActive(false);
    };

    const acquire = async () => {
      if (!shouldLock || document.visibilityState !== 'visible') return;
      if (sentinelRef.current && !sentinelRef.current.released) return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setIsActive(true);
        sentinel.addEventListener('release', () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null;
          }
          if (!cancelled) setIsActive(false);
        });
      } catch {
        if (!cancelled) setIsActive(false);
      }
    };

    if (shouldLock) {
      void acquire();
    } else {
      void release();
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && shouldLock) {
        void acquire();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void release();
    };
  }, [isSupported, shouldLock]);

  return { isSupported, isActive };
}
