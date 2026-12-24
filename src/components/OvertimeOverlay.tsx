import { useEffect, useRef, useState } from 'react';
import type { OvertimeMetrics } from '../utils/time';

interface OvertimeOverlayProps {
  metrics: OvertimeMetrics;
  isPaused: boolean;
}

/**
 * Compositor-only red vignette pulse that smoothly accelerates as overtime grows,
 * strictly capped below WCAG 2.3.1's 3 flashes/sec threshold, and falls back to a
 * steady intensifying glow under prefers-reduced-motion.
 */
export function OvertimeOverlay({ metrics, isPaused }: OvertimeOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<Animation | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;

    if (!metrics.isOvertime) {
      animRef.current?.cancel();
      animRef.current = null;
      el.style.opacity = '0';
      return;
    }

    if (prefersReducedMotion || isPaused) {
      animRef.current?.cancel();
      animRef.current = null;
      // Steady, non-flashing red glow that intensifies over time (or holds steady when paused)
      const steadyOpacity = isPaused ? metrics.intensity * 0.45 : metrics.intensity * 0.8;
      el.style.opacity = steadyOpacity.toFixed(3);
      return;
    }

    if (!animRef.current) {
      el.style.opacity = '';
      animRef.current = el.animate(
        [{ opacity: 0.14 }, { opacity: 0.92 }],
        {
          duration: metrics.baseCycleMs / 2,
          iterations: Infinity,
          direction: 'alternate',
          easing: 'ease-in-out',
        },
      );
    }

    // Smoothly accelerate without restarting the pulse cycle
    animRef.current.playbackRate = metrics.playbackRate;
  }, [metrics.isOvertime, metrics.baseCycleMs, metrics.playbackRate, metrics.intensity, prefersReducedMotion, isPaused]);

  useEffect(() => {
    return () => {
      animRef.current?.cancel();
      animRef.current = null;
    };
  }, []);

  return <div ref={overlayRef} className="overtime-overlay" aria-hidden="true" />;
}
