export const PROGRAMMATIC_SCROLL_EVENT = 'portfolio:programmatic-scroll';

interface SmoothScrollOptions {
  updateHistory?: 'push' | 'replace' | 'none';
  durationMs?: number;
}

let activeRafId = 0;
let activeLockUntil = 0;
let cleanupUserAbort: (() => void) | null = null;
let savedHtmlScrollBehavior: string | null = null;

function restoreHtmlScrollBehavior() {
  if (typeof document !== 'undefined' && savedHtmlScrollBehavior !== null) {
    document.documentElement.style.scrollBehavior = savedHtmlScrollBehavior;
    savedHtmlScrollBehavior = null;
  }
}

export function isProgrammaticScrollActive(): boolean {
  if (activeRafId !== 0) return true;
  if (typeof performance !== 'undefined' && performance.now() < activeLockUntil) {
    return true;
  }
  return false;
}

export function cancelProgrammaticScroll(): void {
  if (activeRafId !== 0 && typeof window !== 'undefined') {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = 0;
  }
  activeLockUntil = 0;
  if (cleanupUserAbort) {
    cleanupUserAbort();
    cleanupUserAbort = null;
  }
  restoreHtmlScrollBehavior();
}

function computeSectionTargetY(el: HTMLElement, sectionKey: string): number {
  if (sectionKey === 'hero') return 0;

  const rect = el.getBoundingClientRect();
  const rawTop = rect.top + window.scrollY;

  // Sticky full-viewport stages (#showcase, #projects, #achievements, #experience on desktop)
  // already have top-0 h-screen pt-16 built in, so landing at rawTop pins cleanly at progress 0.
  const firstChild = el.firstElementChild as HTMLElement | null;
  const hasStickyViewport =
    firstChild && typeof window.getComputedStyle === 'function'
      ? window.getComputedStyle(firstChild).position === 'sticky'
      : false;

  const navbarClearance = hasStickyViewport ? 0 : 64;
  const maxScrollY = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );

  return Math.min(maxScrollY, Math.max(0, Math.round(rawTop - navbarClearance)));
}

function applyHistoryHash(sectionKey: string, mode: 'push' | 'replace' | 'none') {
  if (mode === 'none' || typeof window === 'undefined') return;

  const basePath = `${window.location.pathname}${window.location.search}`;
  const desiredHash = sectionKey === 'hero' ? '' : `#${sectionKey}`;
  const nextUrl = `${basePath}${desiredHash}`;

  try {
    if (mode === 'push') {
      if (window.location.hash !== desiredHash) {
        window.history.pushState(null, '', nextUrl);
      }
    } else if (window.location.hash !== desiredHash) {
      window.history.replaceState(null, '', nextUrl);
    }
  } catch {
    // Ignore history state errors in restricted webviews
  }
}

function startGlide(
  getTargetY: () => number,
  sectionKey: string,
  options?: SmoothScrollOptions
) {
  if (typeof window === 'undefined') return;

  cancelProgrammaticScroll();

  const updateHistory = options?.updateHistory ?? 'push';
  applyHistoryHash(sectionKey, updateHistory);

  window.dispatchEvent(
    new CustomEvent(PROGRAMMATIC_SCROLL_EVENT, { detail: { sectionKey } })
  );

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const startY = window.scrollY;
  const initialDestY = getTargetY();
  const distance = Math.abs(initialDestY - startY);

  if (prefersReduced || distance < 4) {
    activeLockUntil = performance.now() + 180;
    savedHtmlScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, initialDestY);
    restoreHtmlScrollBehavior();
    return;
  }

  savedHtmlScrollBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = 'auto';

  const duration =
    options?.durationMs ??
    Math.min(920, Math.max(460, Math.round(340 + Math.sqrt(distance) * 5.2)));

  const startTime = performance.now();
  activeLockUntil = startTime + duration + 160;

  const handleUserInterrupt = (e: Event) => {
    if (e.type === 'keydown') {
      const ke = e as KeyboardEvent;
      const scrollKeys = [
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
        ' ',
      ];
      if (!scrollKeys.includes(ke.key)) return;
    }
    cancelProgrammaticScroll();
  };

  window.addEventListener('wheel', handleUserInterrupt, { passive: true });
  window.addEventListener('touchmove', handleUserInterrupt, { passive: true });
  window.addEventListener('keydown', handleUserInterrupt, { passive: true });

  cleanupUserAbort = () => {
    window.removeEventListener('wheel', handleUserInterrupt);
    window.removeEventListener('touchmove', handleUserInterrupt);
    window.removeEventListener('keydown', handleUserInterrupt);
  };

  const step = (now: number) => {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / duration);
    // Smooth cubic ease-in-out glide with gentle acceleration and feather-soft landing
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const liveDestY = getTargetY();
    const nextY = Math.round(startY + (liveDestY - startY) * eased);

    activeLockUntil = now + 180;
    window.scrollTo(0, nextY);

    if (t < 1) {
      activeRafId = window.requestAnimationFrame(step);
    } else {
      window.scrollTo(0, liveDestY);
      activeRafId = 0;
      activeLockUntil = performance.now() + 200;
      if (cleanupUserAbort) {
        cleanupUserAbort();
        cleanupUserAbort = null;
      }
      restoreHtmlScrollBehavior();
    }
  };

  activeRafId = window.requestAnimationFrame(step);
}

export function smoothScrollToSection(
  sectionKey: string,
  options?: SmoothScrollOptions
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const cleanKey = sectionKey.replace(/^#/, '');
  if (cleanKey === 'hero') {
    startGlide(() => 0, 'hero', options);
    return true;
  }

  const el = document.getElementById(cleanKey);
  if (!el) return false;

  startGlide(() => computeSectionTargetY(el, cleanKey), cleanKey, options);
  return true;
}

export function smoothScrollToTop(options?: SmoothScrollOptions): void {
  startGlide(() => 0, 'hero', { updateHistory: 'replace', ...options });
}

