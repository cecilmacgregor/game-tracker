import { useEffect, useState } from 'react';
import type { ActiveTurn } from '../types';
import { getActiveElapsedMs } from '../utils/time';

export function useActiveTimer(activeTurn: ActiveTurn | null): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    if (!activeTurn || activeTurn.isPaused || activeTurn.startedAt === null) {
      return;
    }

    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 100);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activeTurn]);

  return getActiveElapsedMs(activeTurn, now);
}
