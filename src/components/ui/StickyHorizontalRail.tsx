'use client';

import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useSyncExternalStore,
} from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
  MotionValue,
} from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface RailContextValue {
  scrollYProgress: MotionValue<number>;
  enableStickyScroll: boolean;
  overflowPx: number;
  viewportWidth: number;
}

const RailContext = createContext<RailContextValue | null>(null);

interface HorizontalRailCardProps {
  children: React.ReactNode;
  className?: string;
}

export function HorizontalRailCard({
  children,
  className = '',
}: HorizontalRailCardProps) {
  const ctx = useContext(RailContext);
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const [metrics, setMetrics] = useState({ left: 0, width: 420, measured: false });

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const measure = () => {
      const nextLeft = el.offsetLeft;
      const nextWidth = el.offsetWidth || 420;
      setMetrics((prev) => {
        if (
          prev.measured &&
          Math.abs(prev.left - nextLeft) <= 1 &&
          Math.abs(prev.width - nextWidth) <= 1
        ) {
          return prev;
        }
        return { left: nextLeft, width: nextWidth, measured: true };
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ctx?.enableStickyScroll, ctx?.overflowPx, ctx?.viewportWidth]);

  // Compute smooth per-card visibility (0..1) as the rail glides sideways
  const computeVisibility = (progress: number): number => {
    if (
      !ctx ||
      !ctx.enableStickyScroll ||
      !metrics.measured ||
      ctx.overflowPx <= 0 ||
      ctx.viewportWidth <= 0
    ) {
      return 1;
    }
    const shift = progress * ctx.overflowPx;
    const visLeft = metrics.left - shift;
    const visRight = metrics.left + metrics.width - shift;
    const overlap = Math.max(
      0,
      Math.min(visRight, ctx.viewportWidth) - Math.max(visLeft, 0)
    );
    const threshold = Math.max(100, Math.min(metrics.width * 0.65, ctx.viewportWidth * 0.45));
    return Math.min(1, Math.max(0, overlap / threshold));
  };

  // Fallback MotionValue if used outside context
  const fallbackScroll = useScroll().scrollYProgress;
  const sourceProgress = ctx ? ctx.scrollYProgress : fallbackScroll;

  const opacity = useTransform(sourceProgress, (p) => {
    if (prefersReducedMotion || !ctx?.enableStickyScroll) return 1;
    const v = computeVisibility(p);
    const eased = v * v * (3 - 2 * v);
    return 0.32 + eased * 0.68;
  });

  const scale = useTransform(sourceProgress, (p) => {
    if (prefersReducedMotion || !ctx?.enableStickyScroll) return 1;
    const v = computeVisibility(p);
    const eased = v * v * (3 - 2 * v);
    return 0.94 + eased * 0.06;
  });

  const y = useTransform(sourceProgress, (p) => {
    if (prefersReducedMotion || !ctx?.enableStickyScroll) return 0;
    const v = computeVisibility(p);
    const eased = v * v * (3 - 2 * v);
    return (1 - eased) * 16;
  });

  if (!ctx?.enableStickyScroll || prefersReducedMotion) {
    return (
      <div key="flow-rail-card" ref={cardRef} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      key="sticky-rail-card"
      ref={cardRef}
      style={{ opacity, scale, y }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface StickyHorizontalRailProps {
  id: string;
  header: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  ambientBackground?: React.ReactNode;
  bgClassName?: string;
  className?: string;
  measureKey?: string | number;
}

function subscribeDesktopMedia(callback: () => void) {
  const mql = window.matchMedia('(min-width: 1024px)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getDesktopSnapshot() {
  return window.matchMedia('(min-width: 1024px)').matches;
}

export function StickyHorizontalRail({
  id,
  header,
  children,
  footer,
  ambientBackground,
  bgClassName = 'bg-[var(--pub-bg)]',
  className = '',
  measureKey,
}: StickyHorizontalRailProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion = useReducedMotion();
  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    () => false
  );

  const [overflowPx, setOverflowPx] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(1200);
  const [mobileScrollPct, setMobileScrollPct] = useState(0.08);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const measure = () => {
      const vw = viewport.clientWidth;
      const diff = Math.max(0, Math.ceil(track.scrollWidth - vw));
      setViewportWidth(vw);
      setOverflowPx(diff);
    };

    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(track);
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measureKey, isDesktop]);

  const enableStickyScroll = isDesktop && !prefersReducedMotion && overflowPx > 16;

  const { scrollYProgress } = useScroll({
    target: outerRef,
    offset: ['start start', 'end end'],
  });

  const x = useTransform(scrollYProgress, [0, 1], [0, -overflowPx]);
  const progressScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  const handleMobileScroll = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const maxScroll = Math.max(1, vp.scrollWidth - vp.clientWidth);
    const pct = Math.min(1, Math.max(0.08, vp.scrollLeft / maxScroll));
    setMobileScrollPct(pct);
  };

  const scrollMobileBy = (delta: number) => {
    viewportRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section
      id={id}
      ref={outerRef}
      style={
        enableStickyScroll
          ? { height: `calc(100vh + ${overflowPx}px)` }
          : undefined
      }
      className={`relative ${bgClassName} text-[var(--pub-text)] border-b border-[var(--pub-border)] transition-colors ${className}`}
    >
      <div
        className={
          enableStickyScroll
            ? 'sticky top-0 h-screen flex flex-col justify-center overflow-hidden pt-16 pb-5'
            : 'relative py-14 sm:py-20 overflow-hidden'
        }
      >
        {ambientBackground}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
          {header}

          {/* Horizontal Scroll Progress Indicator (Desktop Sticky + Mobile Swipe Bar) */}
          {enableStickyScroll ? (
            <div className="mb-3.5 flex items-center gap-3">
              <div className="h-1 flex-1 rounded-full bg-[var(--pub-surface-soft)] overflow-hidden">
                <motion.div
                  className="h-full origin-left bg-[var(--pub-accent-text)]"
                  style={{ scaleX: progressScaleX }}
                />
              </div>
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[var(--pub-text-muted)] shrink-0">
                Scroll ↓ to glide →
              </span>
            </div>
          ) : overflowPx > 16 ? (
            <div className="mb-3 flex items-center gap-2.5">
              <div className="h-1 flex-1 rounded-full bg-[var(--pub-surface-soft)] overflow-hidden">
                <div
                  className="h-full bg-[var(--pub-accent-text)] transition-all duration-150 rounded-full"
                  style={{ width: `${Math.round(mobileScrollPct * 100)}%` }}
                />
              </div>
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--pub-text-muted)] shrink-0">
                Swipe →
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollMobileBy(-280)}
                  aria-label="Scroll left"
                  className="w-7 h-7 rounded-lg border border-[var(--pub-border)] bg-[var(--pub-surface)] text-[var(--pub-text)] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollMobileBy(280)}
                  aria-label="Scroll right"
                  className="w-7 h-7 rounded-lg border border-[var(--pub-border)] bg-[var(--pub-surface)] text-[var(--pub-text)] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          {/* Horizontal Track Viewport */}
          <div
            ref={viewportRef}
            onScroll={!enableStickyScroll ? handleMobileScroll : undefined}
            className={
              enableStickyScroll
                ? 'overflow-hidden -mx-1 px-1 py-2'
                : 'overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 pb-2'
            }
          >
            <RailContext.Provider
              value={{
                scrollYProgress,
                enableStickyScroll,
                overflowPx,
                viewportWidth,
              }}
            >
              <motion.div
                ref={trackRef}
                style={enableStickyScroll ? { x } : undefined}
                className="relative flex items-stretch gap-3.5 sm:gap-5 w-max pr-4 sm:pr-6 lg:pr-0 will-change-transform"
              >
                {children}
              </motion.div>
            </RailContext.Provider>
          </div>

          {footer && <div className="mt-4">{footer}</div>}
        </div>
      </div>
    </section>
  );
}
