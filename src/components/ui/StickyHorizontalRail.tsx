'use client';

import React, { useRef, useState, useEffect, useSyncExternalStore } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';

interface StickyHorizontalRailProps {
  id: string;
  header: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  /** Change this key whenever the item count changes (e.g., filter changes) so overflow recalculates */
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

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const measure = () => {
      const diff = Math.max(0, Math.ceil(track.scrollWidth - viewport.clientWidth));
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

  return (
    <section
      id={id}
      ref={outerRef}
      style={
        enableStickyScroll
          ? { height: `calc(100vh + ${overflowPx}px)` }
          : undefined
      }
      className={`relative bg-[var(--pub-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)] ${className}`}
    >
      <div
        className={
          enableStickyScroll
            ? 'sticky top-0 h-screen flex flex-col justify-center overflow-hidden pt-20 pb-10'
            : 'py-20 sm:py-24'
        }
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          {header}

          {/* Horizontal Scroll Progress Indicator (Desktop sticky mode) */}
          {enableStickyScroll && (
            <div className="mb-5 flex items-center gap-3">
              <div className="h-1 flex-1 rounded-full bg-[var(--pub-surface-soft)] overflow-hidden">
                <motion.div
                  className="h-full origin-left bg-[var(--pub-accent-text)]"
                  style={{ scaleX: progressScaleX }}
                />
              </div>
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[var(--pub-text-muted)] shrink-0">
                Scroll ↓ untuk geser →
              </span>
            </div>
          )}

          {/* Horizontal Track Viewport */}
          <div
            ref={viewportRef}
            className={
              enableStickyScroll
                ? 'overflow-hidden -mx-1 px-1 py-1'
                : 'overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 pb-3'
            }
          >
            <motion.div
              ref={trackRef}
              style={enableStickyScroll ? { x } : undefined}
              className="flex items-stretch gap-5 w-max will-change-transform"
            >
              {children}
            </motion.div>
          </div>

          {footer && <div className="mt-5">{footer}</div>}
        </div>
      </div>
    </section>
  );
}
