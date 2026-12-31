'use client';

import React, { useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  useMotionValueEvent,
  useReducedMotion,
  AnimatePresence,
} from 'framer-motion';
import { CoverPhotoItem, Profile, Project } from '@/types/database';
import { SafeImage } from '@/components/ui/SafeImage';
import { smoothScrollToSection } from '@/lib/utils/smooth-scroll';
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderGit2,
  Mail,
  Code2,
  MapPin,
} from 'lucide-react';

interface HeroSectionProps {
  profile: Profile;
  projects?: Project[];
  coverPhotos?: CoverPhotoItem[];
}

function subscribeDesktopMedia(callback: () => void) {
  const mql = window.matchMedia('(min-width: 1024px)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getDesktopSnapshot() {
  return window.matchMedia('(min-width: 1024px)').matches;
}

function subscribeSmMedia(callback: () => void) {
  const mql = window.matchMedia('(min-width: 640px)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getSmSnapshot() {
  return window.matchMedia('(min-width: 640px)').matches;
}

export function HeroSection({ profile, projects = [], coverPhotos }: HeroSectionProps) {
  const showcaseRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    () => false
  );
  const isSm = useSyncExternalStore(
    subscribeSmMedia,
    getSmSnapshot,
    () => false
  );

  // Interactive cursor parallax for Cover watermark & glow
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 90, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 90, damping: 24 });

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx * 28);
    mouseY.set(ny * 18);
  };

  // 3 Linked Fanned Portrait Cards (dynamic from CMS settings.appearance.cover_photos, with fallbacks)
  const fallbackCards = [
    {
      id: 'cover-1',
      src: '/images/abrar-cover-1.jpg',
      caption: 'Campus & Organization',
      tag: '01',
    },
    {
      id: 'cover-2',
      src: profile.profile_image_path,
      caption: profile.display_name,
      tag: '02',
    },
    {
      id: 'cover-3',
      src: '/images/abrar-cover-3.jpg',
      caption: 'GenBI · Bank Indonesia',
      tag: '03',
    },
  ];

  const portraitCards = [0, 1, 2].map((idx) => {
    const custom = coverPhotos?.[idx];
    const fallback = fallbackCards[idx];
    const hasCustomUrl = Boolean(custom?.url && custom.url.trim().length > 0);
    return {
      id: custom?.id || fallback.id,
      src: hasCustomUrl ? custom!.url : fallback.src,
      caption: custom?.caption?.trim() ? custom.caption : fallback.caption,
      tag: `0${idx + 1}`,
    };
  });

  const [frontCardIndex, setFrontCardIndex] = useState(1);
  const [deckHovered, setDeckHovered] = useState(false);

  // Compute left / center / right slot position relative to active frontCardIndex
  const getCardSlot = (idx: number): 'left' | 'center' | 'right' => {
    if (idx === frontCardIndex) return 'center';
    if ((frontCardIndex + 2) % 3 === idx) return 'left';
    return 'right';
  };

  // Page 2 Widescreen Project Showcase state
  const showcaseProjects = projects.filter((p) => p.is_visible !== false);
  const totalSlides = showcaseProjects.length;
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: showcaseRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (!isDesktop || prefersReducedMotion || totalSlides <= 1) return;
    const idx = Math.min(totalSlides - 1, Math.max(0, Math.floor(latest * totalSlides)));
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  });

  const progressBarScaleX = useTransform(scrollYProgress, [0, 1], [0.08, 1]);
  const enableStickyStage = isDesktop && !prefersReducedMotion && totalSlides > 1;
  const currentProject = showcaseProjects[activeIndex] || null;

  const handlePrev = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? totalSlides - 1 : prev - 1));
  };

  const handleNext = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
  };

  return (
    <>
      {/* ===================================================================== */}
      {/* PAGE 1: PERSONAL COVER (Full Viewport + 3 Linked Interactive Cards)   */}
      {/* ===================================================================== */}
      <section
        id="hero"
        onMouseMove={handleHeroMouseMove}
        className="relative min-h-[100svh] flex items-center bg-[var(--sec-hero-bg)] text-[var(--pub-text)] ink-grid-bg border-b border-[var(--pub-border)] pt-20 pb-12 sm:pt-24 sm:pb-16 overflow-hidden transition-colors"
      >
        {/* Interactive Floating Ambient Signal Glow */}
        <motion.div
          style={prefersReducedMotion ? undefined : { x: smoothX, y: smoothY }}
          className="pointer-events-none absolute inset-x-0 top-0 h-[500px] opacity-65 dark:opacity-100"
          aria-hidden="true"
        >
          <div
            className="w-full h-full"
            style={{
              background:
                'radial-gradient(50% 48% at 72% 28%, var(--pub-accent-soft) 0%, transparent 72%)',
            }}
          />
        </motion.div>

        {/* Giant Edge-to-Edge Translucent Name Watermark with Subtle Mouse Parallax */}
        <motion.div
          aria-hidden="true"
          style={prefersReducedMotion ? undefined : { x: smoothX }}
          className="pointer-events-none select-none absolute inset-x-0 -bottom-3 sm:-bottom-6 lg:-bottom-8 flex justify-center overflow-hidden z-0"
        >
          <span className="font-display font-extrabold lowercase tracking-[-0.045em] leading-[0.82] whitespace-nowrap text-[16vw] sm:text-[13.5vw] lg:text-[11.5vw] text-[#121212]/[0.06] dark:text-[#F2F2EE]/[0.075]">
            {profile.display_name}
          </span>
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-8 items-center">
            {/* LEFT: Kinetic Personal Intro */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 flex flex-col items-start text-left space-y-4 sm:space-y-6"
            >
              <div className="space-y-2 sm:space-y-3">
                <p className="font-mono-tech text-[11px] sm:text-sm font-semibold uppercase tracking-[0.16em] text-[var(--pub-accent-text)]">
                  {profile.headline}
                </p>

                <h1 className="font-display text-[2.25rem] sm:text-6xl lg:text-[4.2rem] font-extrabold tracking-[-0.03em] leading-[1.03] text-[var(--pub-text)]">
                  {profile.display_name}
                  <span className="text-[var(--pub-accent-text)]">.</span>
                </h1>
              </div>

              <p className="text-sm sm:text-lg text-[var(--pub-text-secondary)] max-w-xl leading-relaxed">
                {profile.short_bio}
              </p>

              {/* Personal Metadata Tags */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-mono-tech text-[var(--pub-text-secondary)]">
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--pub-surface)] border border-[var(--pub-border)]">
                  <Code2 className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  <span>Informatics Engineering</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--pub-surface)] border border-[var(--pub-border)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  <span>Indonesia</span>
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2 w-full sm:w-auto">
                <motion.a
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  href={profile.primary_cta_target || '#projects'}
                  onClick={(e) => {
                    const target = profile.primary_cta_target || '#projects';
                    if (target.startsWith('#')) {
                      e.preventDefault();
                      smoothScrollToSection(target, { updateHistory: 'push' });
                    }
                  }}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 sm:py-3.5 rounded-xl font-display font-bold text-xs sm:text-sm bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] transition-colors cursor-pointer"
                >
                  <FolderGit2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{profile.primary_cta_label || 'Explore Projects'}</span>
                </motion.a>

                <motion.a
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  href={profile.secondary_cta_target || '#contact'}
                  onClick={(e) => {
                    const target = profile.secondary_cta_target || '#contact';
                    if (target.startsWith('#')) {
                      e.preventDefault();
                      smoothScrollToSection(target, { updateHistory: 'push' });
                    }
                  }}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 sm:py-3.5 rounded-xl font-display font-bold text-xs sm:text-sm bg-[var(--pub-surface)] hover:bg-[var(--pub-surface-soft)] text-[var(--pub-text)] border border-[var(--pub-border-strong)] transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{profile.secondary_cta_label || 'Get in Touch'}</span>
                </motion.a>
              </div>
            </motion.div>

            {/* RIGHT: 3 Linked / Fanned Interactive Photo Cards ("3 Kartu Bergandeng") */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 flex flex-col items-center justify-center pt-2 lg:pt-0"
            >
              <div
                onMouseEnter={() => isSm && setDeckHovered(true)}
                onMouseLeave={() => setDeckHovered(false)}
                className="relative w-full max-w-[330px] sm:max-w-[460px] h-[255px] sm:h-[395px] flex items-center justify-center"
              >
                {/* Rotating Interactive Orbital Signal Ring behind the 3 Portrait Cards */}
                <motion.div
                  aria-hidden="true"
                  animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute w-[235px] sm:w-[370px] h-[235px] sm:h-[370px] rounded-full border border-dashed border-[var(--pub-accent-text)]/25"
                >
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-[var(--pub-accent)] shadow-[0_0_14px_rgba(200,255,61,0.8)]" />
                </motion.div>
                <motion.div
                  aria-hidden="true"
                  animate={prefersReducedMotion ? undefined : { rotate: -360 }}
                  transition={{ duration: 38, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute w-[185px] sm:w-[295px] h-[185px] sm:h-[295px] rounded-full border border-[var(--pub-border-strong)]/40"
                />
                {portraitCards.map((card, idx) => {
                  const slot = getCardSlot(idx);
                  const isCenter = slot === 'center';
                  const baseSpread = isSm ? 86 : 56;
                  const hoverSpread = isSm ? 112 : 56;
                  const xOffset =
                    slot === 'left'
                      ? -(deckHovered ? hoverSpread : baseSpread)
                      : slot === 'right'
                      ? deckHovered
                        ? hoverSpread
                        : baseSpread
                      : 0;
                  const rotateDeg =
                    slot === 'left'
                      ? deckHovered
                        ? -10
                        : -7
                      : slot === 'right'
                      ? deckHovered
                        ? 10
                        : 7
                      : 0;
                  const yOffset = isCenter ? (deckHovered ? -8 : 0) : isSm ? 16 : 12;
                  const scaleVal = isCenter ? 1 : 0.85;

                  return (
                    <motion.button
                      key={card.id}
                      type="button"
                      onClick={() => setFrontCardIndex(idx)}
                      aria-label={`Bring photo ${card.caption} to front`}
                      animate={{ x: xOffset, y: yOffset, rotate: rotateDeg, scale: scaleVal }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 220, damping: 24 }
                      }
                      style={{ zIndex: isCenter ? 30 : slot === 'left' ? 15 : 10 }}
                      className={`absolute w-[154px] sm:w-[235px] lg:w-[245px] aspect-[3/4] rounded-2xl sm:rounded-3xl p-1.5 sm:p-2 bg-[var(--pub-surface)] border shadow-2xl text-left cursor-pointer focus:outline-none ${
                        isCenter
                          ? 'border-[var(--pub-accent-text)] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)]'
                          : 'border-[var(--pub-border-strong)] opacity-90 hover:opacity-100'
                      }`}
                    >
                      <div className="relative w-full h-full rounded-xl sm:rounded-2xl overflow-hidden bg-[var(--pub-surface-soft)]">
                        <SafeImage
                          src={card.src}
                          alt={card.caption}
                          fill
                          sizes="(max-width: 640px) 160px, 250px"
                          priority={isCenter}
                          className="object-cover object-top transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                        {/* Card Index Badge */}
                        <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 px-1.5 sm:px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs border border-white/15 font-mono-tech text-[9px] sm:text-[10px] font-bold text-[#C8FF3D]">
                          {card.tag}
                        </span>

                        {/* Card Footer Label */}
                        <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3 text-[#F2F2EE]">
                          <p className="font-display font-bold text-[11px] sm:text-sm leading-tight truncate">
                            {card.caption}
                          </p>
                          {isCenter && (
                            <span className="inline-flex items-center gap-1 font-mono-tech text-[9px] sm:text-[10px] text-[#C8FF3D] mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C8FF3D] animate-pulse" />
                              Active
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Interactive Card Switcher Pills */}
              <div className="mt-3 sm:mt-4 flex items-center gap-2">
                {portraitCards.map((card, idx) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setFrontCardIndex(idx)}
                    aria-label={`Select photo ${card.tag}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      frontCardIndex === idx
                        ? 'w-7 bg-[var(--pub-accent-text)]'
                        : 'w-2 bg-[var(--pub-border-strong)] hover:bg-[var(--pub-text-muted)]'
                    }`}
                  />
                ))}
              </div>
              <p className="sm:hidden mt-2 font-mono-tech text-[10px] text-[var(--pub-text-muted)]">
                Tap any card to switch photo
              </p>
            </motion.div>
          </div>

          {/* Scroll Cue to Page 2 Showcase */}
          {totalSlides > 0 && (
            <div className="mt-6 sm:mt-10 flex justify-center">
              <a
                href="#showcase"
                onClick={(e) => {
                  e.preventDefault();
                  smoothScrollToSection('showcase', { updateHistory: 'push' });
                }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] font-mono-tech text-[11px] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)] transition-colors"
              >
                <span>Scroll to preview projects</span>
                <ArrowDown className="w-3.5 h-3.5 text-[var(--pub-accent-text)] animate-bounce" />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PAGE 2: FULL-SCREEN WIDESCREEN DEVICE SHOWCASE (Scroll-Driven)        */}
      {/* ===================================================================== */}
      {totalSlides > 0 && currentProject && (
        <section
          id="showcase"
          ref={showcaseRef}
          style={
            enableStickyStage
              ? { height: `calc(100vh + ${(totalSlides - 1) * 45}vh)` }
              : undefined
          }
          className="relative bg-[var(--sec-showcase-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)] transition-colors"
        >
          <div
            className={
              enableStickyStage
                ? 'sticky top-0 h-screen flex flex-col justify-center overflow-hidden pt-16 pb-6'
                : 'relative py-16 sm:py-20 overflow-hidden'
            }
          >
            {/* Ambient Pulsing Screen Backlight */}
            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }
              }
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-[520px] h-[420px] rounded-full blur-[120px]"
              style={{
                background:
                  'radial-gradient(circle, var(--pub-accent-soft) 0%, transparent 70%)',
              }}
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col gap-4 relative z-10">
              {/* Top Bar: Active Project Counter + Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tech text-xs font-bold uppercase tracking-[0.16em] text-[var(--pub-accent-text)] shrink-0">
                    {String(activeIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
                  </span>
                  <span className="text-[var(--pub-border-strong)]" aria-hidden="true">/</span>
                  <h2 className="font-display font-extrabold text-lg sm:text-2xl text-[var(--pub-text)] truncate">
                    {currentProject.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/projects/${currentProject.slug}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] font-display font-bold text-xs transition-colors"
                  >
                    <span>Case Study</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>

                  {totalSlides > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Previous project"
                        className="w-9 h-9 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] flex items-center justify-center text-[var(--pub-text)] transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Next project"
                        className="w-9 h-9 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] flex items-center justify-center text-[var(--pub-text)] transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Scroll Progress Rail */}
              {enableStickyStage && (
                <div className="h-1 w-full rounded-full bg-[var(--pub-surface-soft)] overflow-hidden">
                  <motion.div
                    className="h-full origin-left bg-[var(--pub-accent-text)]"
                    style={{ scaleX: progressBarScaleX }}
                  />
                </div>
              )}

              {/* Widescreen Laptop / Desktop Frame (16:9 Uncropped) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8">
                  <div className="relative mx-auto w-full">
                    <div className="rounded-t-2xl sm:rounded-t-3xl rounded-b-xl bg-[#14141B] border-2 border-[#2D2D3A] p-2 sm:p-3 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.5)]">
                      <div className="flex items-center justify-between px-2 pb-2 mb-1.5 border-b border-white/10">
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                        </div>

                        <div className="px-3 py-0.5 rounded-md bg-white/5 border border-white/10 font-mono-tech text-[10px] text-[#B4B4C2] truncate max-w-[220px] sm:max-w-xs">
                          /projects/{currentProject.slug}
                        </div>

                        <span className="font-mono-tech text-[10px] text-[#C8FF3D]">
                          {currentProject.year}
                        </span>
                      </div>

                      <div
                        onTouchStart={(e) => {
                          touchStartXRef.current = e.touches[0]?.clientX ?? null;
                        }}
                        onTouchEnd={(e) => {
                          if (touchStartXRef.current === null) return;
                          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
                          touchStartXRef.current = null;
                          if (Math.abs(dx) > 40) {
                            if (dx < 0) handleNext();
                            else handlePrev();
                          }
                        }}
                        className="relative aspect-video w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#0B0B0F]"
                      >
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={currentProject.id}
                            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.25,
                              ease: 'easeOut',
                            }}
                            className="absolute inset-0"
                          >
                            <Link
                              href={`/projects/${currentProject.slug}`}
                              className="group block relative w-full h-full"
                              aria-label={`Open case study for ${currentProject.title}`}
                            >
                              <SafeImage
                                src={currentProject.cover_image_path}
                                alt={currentProject.title}
                                fill
                                sizes="(max-width: 1024px) 100vw, 66vw"
                                priority={activeIndex === 0}
                                className="object-contain bg-[#0B0B0F] transition-transform duration-500 group-hover:scale-[1.015]"
                              />
                            </Link>
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>

                    <div
                      aria-hidden="true"
                      className="mx-auto w-[92%] h-2.5 sm:h-3 rounded-b-2xl bg-gradient-to-b from-[#2A2A36] to-[#1A1A23] border-x border-b border-[#3A3A4A] flex items-center justify-center"
                    >
                      <div className="w-16 h-1 rounded-full bg-white/15" />
                    </div>
                  </div>
                </div>

                {/* Right Project Context Panel */}
                <div className="lg:col-span-4 flex flex-col justify-between gap-3.5 sm:gap-4">
                  <div className="rounded-2xl bg-[var(--pub-surface)] border border-[var(--pub-border)] p-4 sm:p-6 space-y-3.5 sm:space-y-4">
                    <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px]">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25 text-[var(--pub-accent-text)] font-bold uppercase">
                        {currentProject.category}
                      </span>
                      <span className="text-[var(--pub-text-muted)]">{currentProject.year}</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display font-extrabold text-xl leading-snug text-[var(--pub-text)]">
                        {currentProject.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--pub-text-secondary)] leading-relaxed line-clamp-4">
                        {currentProject.short_description}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {currentProject.technologies.slice(0, 6).map((tech, idx) => (
                        <span
                          key={idx}
                          className="font-mono-tech text-[10px] px-2 py-0.5 rounded-md bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)]"
                        >
                          {tech}
                        </span>
                      ))}
                      {currentProject.technologies.length > 6 && (
                        <span className="font-mono-tech text-[10px] px-1.5 py-0.5 text-[var(--pub-text-muted)]">
                          +{currentProject.technologies.length - 6}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/projects/${currentProject.slug}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] font-display font-bold text-xs flex items-center justify-between transition-colors"
                    >
                      <span>Open Full Case Study</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>

                  {totalSlides > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
                      {showcaseProjects.map((proj, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            aria-label={`Show ${proj.title}`}
                            className={`px-2.5 py-1 rounded-lg font-mono-tech text-[11px] font-semibold border transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] border-transparent'
                                : 'bg-[var(--pub-surface)] text-[var(--pub-text-muted)] border-[var(--pub-border)] hover:text-[var(--pub-text)]'
                            }`}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
