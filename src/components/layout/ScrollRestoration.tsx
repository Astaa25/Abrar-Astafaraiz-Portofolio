'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  PROGRAMMATIC_SCROLL_EVENT,
  smoothScrollToSection,
} from '@/lib/utils/smooth-scroll';

const REFRESH_Y_KEY = 'abrar_portfolio_refresh_y';

export function ScrollRestoration() {
  const pathname = usePathname();

  useEffect(() => {
    if (
      pathname?.startsWith('/finance') ||
      pathname?.startsWith('/admin') ||
      pathname?.startsWith('/adalah')
    ) {
      if ('scrollRestoration' in history) {
        history.scrollRestoration = 'auto';
      }
      return;
    }

    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let startTimer: ReturnType<typeof setTimeout> | null = null;
    let hashTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const cancelAnimation = () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (startTimer) clearTimeout(startTimer);
      if (hashTimer) clearTimeout(hashTimer);
    };

    const animateScrollToTop = (fromY: number) => {
      if (prefersReduced || fromY <= 4) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      const startY = Math.min(fromY, 1800);
      window.scrollTo({ top: startY, behavior: 'auto' });

      const durationMs = Math.min(1150, Math.max(650, Math.round(startY * 0.7)));
      const startTime = performance.now();

      const step = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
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

    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const isReload = navEntries?.[0]?.type === 'reload';
    const savedYRaw = sessionStorage.getItem(REFRESH_Y_KEY);
    const savedY = savedYRaw ? parseInt(savedYRaw, 10) : 0;
    sessionStorage.removeItem(REFRESH_Y_KEY);

    if (isReload) {
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }

      const currentY = window.scrollY;
      const originY = Math.max(currentY, isNaN(savedY) ? 0 : savedY);

      if (originY > 4) {
        if (prefersReduced) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else {
          const isHome = window.location.pathname === '/';
          const startDelay = isHome ? 2850 : 120;
          const cappedStart = Math.min(originY, 1800);
          window.scrollTo({ top: cappedStart, behavior: 'auto' });
          startTimer = setTimeout(() => {
            if (!cancelled) {
              animateScrollToTop(cappedStart);
            }
          }, startDelay);
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    } else if (window.location.hash) {
      // Fresh navigation to a hash URL (e.g. /#experience): glide accurately after sticky sections measure
      const targetHash = window.location.hash.replace(/^#/, '');
      const isHome = window.location.pathname === '/';
      const delay = isHome && !prefersReduced ? 2980 : 220;
      hashTimer = setTimeout(() => {
        if (!cancelled && targetHash) {
          smoothScrollToSection(targetHash, { updateHistory: 'none', durationMs: 650 });
        }
      }, delay);
    } else {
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
    window.addEventListener(PROGRAMMATIC_SCROLL_EVENT, cancelAnimation);
    window.addEventListener('mousedown', cancelAnimation, { passive: true, once: true });
    window.addEventListener('keydown', cancelAnimation, { passive: true, once: true });
    window.addEventListener('wheel', cancelAnimation, { passive: true, once: true });
    window.addEventListener('touchstart', cancelAnimation, { passive: true, once: true });

    return () => {
      cancelAnimation();
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener(PROGRAMMATIC_SCROLL_EVENT, cancelAnimation);
      window.removeEventListener('mousedown', cancelAnimation);
      window.removeEventListener('keydown', cancelAnimation);
      window.removeEventListener('wheel', cancelAnimation);
      window.removeEventListener('touchstart', cancelAnimation);
    };
  }, [pathname]);

  return null;
}
