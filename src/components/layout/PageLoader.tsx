'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Image from 'next/image';

const LOADER_SEEN_KEY = 'abrar_ink_loader_seen';

export function PageLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return;
    try {
      if (sessionStorage.getItem(LOADER_SEEN_KEY) === '1') {
        return;
      }
      sessionStorage.setItem(LOADER_SEEN_KEY, '1');
    } catch {}

    const showTimer = setTimeout(() => setVisible(true), 0);

    let pct = 0;
    const interval = setInterval(() => {
      pct = Math.min(100, pct + Math.floor(Math.random() * 18) + 12);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(interval);
      }
    }, 85);

    const hideTimer = setTimeout(() => {
      setProgress(100);
      setVisible(false);
    }, 950);

    return () => {
      clearTimeout(showTimer);
      clearInterval(interval);
      clearTimeout(hideTimer);
    };
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="ink-page-loader"
          initial={{ y: 0 }}
          exit={{
            y: '-100%',
            transition: { duration: 0.55, ease: [0.76, 0, 0.24, 1] },
          }}
          aria-hidden="true"
          className="fixed inset-0 z-[100] bg-[#0B0B0F] text-[#F2F2EE] flex flex-col items-center justify-center p-6 select-none"
        >
          {/* Ambient Signal Glow */}
          <div
            className="pointer-events-none absolute w-[420px] h-[420px] rounded-full opacity-35 blur-[110px]"
            style={{ background: 'radial-gradient(circle, #C8FF3D 0%, transparent 70%)' }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="relative z-10 flex flex-col items-center gap-6 w-full max-w-xs"
          >
            {/* Brand Emblem */}
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-16 h-16 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(200,255,61,0.22)]"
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

            {/* Name + Progress Bar */}
            <div className="w-full space-y-2.5 text-center">
              <p className="font-display font-extrabold text-lg tracking-tight text-[#F2F2EE]">
                Abrar Astafaraiz<span className="text-[#C8FF3D]">.</span>
              </p>

              <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full bg-[#C8FF3D] origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.max(0.08, progress / 100) }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                />
              </div>

              <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-widest text-[#8C8C99]">
                <span>Loading Portfolio</span>
                <span className="text-[#C8FF3D] font-bold">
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
