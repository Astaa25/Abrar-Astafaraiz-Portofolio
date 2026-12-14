'use client';

import { useEffect } from 'react';

const REFRESH_Y_KEY = 'abrar_portfolio_refresh_y';

export function ScrollRestoration() {
  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let startTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const cancelAnimation = () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (startTimer) clearTimeout(startTimer);
    };

    const animateScrollToTop = (fromY: number) => {
      if (prefersReduced || fromY <= 4) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      const startY = Math.min(fromY, 1800);
      window.scrollTo({ top: startY, behavior: 'auto' });

      const durationMs = Math.min(1300, Math.max(700, Math.round(startY * 0.75)));
      const startTime = performance.now();

      const step = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        // Smooth quintic ease-in-out glide back to the very top
        const eased =
          t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const nextY = Math.round(startY * (1 - eased));
        window.scrollTo({ top: nextY, behavior: 'auto' });

        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      };

      rafId = requestAnimationFrame(step);
    };

    // Detect if this page load is a refresh or if we started scrolled down
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const isReload = navEntries?.[0]?.type === 'reload';
    const savedYRaw = sessionStorage.getItem(REFRESH_Y_KEY);
    const savedY = savedYRaw ? parseInt(savedYRaw, 10) : 0;
    sessionStorage.removeItem(REFRESH_Y_KEY);

    if (isReload && window.location.hash) {
      // Clear stale hash on refresh so user glides smoothly back to the top cover
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    const currentY = window.scrollY;
    const originY = isReload ? Math.max(currentY, isNaN(savedY) ? 0 : savedY) : currentY;

    if (originY > 4) {
      if (prefersReduced) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        // Hold starting scroll position while the 3s home loader curtain is active,
        // then glide gently back up to top (0, 0) as the page reveals.
        const isHome = window.location.pathname === '/';
        const startDelay = isHome ? 2850 : 120;
        const cappedStart = Math.min(originY, 1800);
        window.scrollTo({ top: cappedStart, behavior: 'auto' });
        startTimer = setTimeout(() => {
          animateScrollToTop(cappedStart);
        }, startDelay);
      }
    } else if (!window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    const handleBeforeUnload = () => {
      try {
        sessionStorage.setItem(REFRESH_Y_KEY, String(Math.round(window.scrollY)));
      } catch {
        // ignore storage errors
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('wheel', cancelAnimation, { passive: true, once: true });
    window.addEventListener('touchstart', cancelAnimation, { passive: true, once: true });

    return () => {
      cancelAnimation();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('wheel', cancelAnimation);
      window.removeEventListener('touchstart', cancelAnimation);
    };
  }, []);

  return null;
}
