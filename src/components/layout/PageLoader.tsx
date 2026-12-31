'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Image from 'next/image';

const LOADER_DURATION_MS = 2950;

function getStatusLabel(progress: number): string {
  if (progress < 28) return 'Initializing Ink & Signal';
  if (progress < 60) return 'Loading Projects & Case Studies';
  if (progress < 88) return 'Calibrating Motion & Surfaces';
  return 'Ready to Explore';
}

export function PageLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      const immediateHide = setTimeout(() => setVisible(false), 0);
      return () => clearTimeout(immediateHide);
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / (LOADER_DURATION_MS - 120));
      // Smooth ease-out curve for the percentage counter
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      setProgress(Math.min(100, Math.round(eased * 100)));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    const hideTimer = setTimeout(() => {
      setProgress(100);
      setVisible(false);
    }, LOADER_DURATION_MS);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(hideTimer);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="ink-page-loader"
          initial={{ y: 0, opacity: 1 }}
          exit={{
            y: '-100%',
            pointerEvents: 'none',
            transition: { duration: 0.65, ease: [0.76, 0, 0.24, 1] },
          }}
          aria-hidden="true"
          className="fixed inset-0 z-[100] bg-[#0B0B0F] text-[#F2F2EE] flex flex-col items-center justify-center p-6 select-none overflow-hidden"
        >
          {/* Subtle Technical Grid */}
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(242,242,238,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(242,242,238,0.06) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />

          {/* Pulsing Signal Lime Glow */}
          <motion.div
            animate={{ scale: [1, 1.14, 1], opacity: [0.28, 0.44, 0.28] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute w-[460px] h-[460px] rounded-full blur-[120px]"
            style={{ background: 'radial-gradient(circle, #C8FF3D 0%, transparent 70%)' }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="relative z-10 flex flex-col items-center gap-7 w-full max-w-xs"
          >
            {/* Orbital Animated Rings + Brand Emblem */}
            <div className="relative w-28 h-28 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-dashed border-[#C8FF3D]/45"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-2.5 rounded-full border border-white/15"
              />

              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                className="relative w-16 h-16 rounded-2xl overflow-hidden bg-[#F3F0E9] shadow-[0_0_45px_rgba(200,255,61,0.3)] border border-white/15"
              >
                <Image
                  src="/images/brand-logo-ink.svg"
                  alt="Abrar Astafaraiz"
                  fill
                  sizes="64px"
                  priority
                  className="object-contain"
                />
              </motion.div>
            </div>

            {/* Name, Status & Progress Rail */}
            <div className="w-full space-y-3 text-center">
              <div className="space-y-1">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.26em] text-[#C8FF3D]">
                  Portfolio • 2026
                </p>
                <p className="font-display font-extrabold text-xl tracking-tight text-[#F2F2EE]">
                  Abrar Astafaraiz<span className="text-[#C8FF3D]">.</span>
                </p>
              </div>

              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full bg-[#C8FF3D] origin-left rounded-full"
                  style={{ width: `${Math.max(4, progress)}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-wider text-[#9A9AA8]">
                <span className="truncate">{getStatusLabel(progress)}</span>
                <span className="text-[#C8FF3D] font-bold shrink-0">
                  {String(progress).padStart(3, '0')}%
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
