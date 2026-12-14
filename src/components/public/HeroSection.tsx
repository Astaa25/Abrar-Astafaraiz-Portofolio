'use client';

import React, { useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  useReducedMotion,
  AnimatePresence,
} from 'framer-motion';
import { Profile, Project } from '@/types/database';
import { SafeImage } from '@/components/ui/SafeImage';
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
}

function subscribeDesktopMedia(callback: () => void) {
  const mql = window.matchMedia('(min-width: 1024px)');
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getDesktopSnapshot() {
  return window.matchMedia('(min-width: 1024px)').matches;
}

export function HeroSection({ profile, projects = [] }: HeroSectionProps) {
  const showcaseRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isDesktop = useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    () => false
  );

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
      {/* PAGE 1: PERSONAL COVER (Full Viewport — Foto & Identitas Personal)    */}
      {/* ===================================================================== */}
      <section
        id="hero"
        className="relative min-h-screen flex items-center bg-[var(--pub-bg)] text-[var(--pub-text)] ink-grid-bg border-b border-[var(--pub-border)] pt-24 pb-16 overflow-hidden"
      >
        {/* Subtle radial signal wash */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[460px] opacity-60 dark:opacity-100"
          style={{
            background:
              'radial-gradient(55% 50% at 74% 25%, var(--pub-accent-soft) 0%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        {/* Giant Edge-to-Edge Translucent Name Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 -bottom-3 sm:-bottom-6 lg:-bottom-8 flex justify-center overflow-hidden z-0"
        >
          <span className="font-display font-extrabold lowercase tracking-[-0.045em] leading-[0.82] whitespace-nowrap text-[16vw] sm:text-[13.5vw] lg:text-[11.5vw] text-[#121212]/[0.06] dark:text-[#F2F2EE]/[0.075]">
            {profile.display_name}
          </span>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT: Personal Intro, Name, Headline, Bio, CTAs */}
            <div className="lg:col-span-7 flex flex-col items-start text-left space-y-6">
              <div className="space-y-3">
                <p className="font-mono-tech text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
                  {profile.headline}
                </p>

                <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-[-0.03em] leading-[1.02] text-[var(--pub-text)]">
                  {profile.display_name}
                  <span className="text-[var(--pub-accent-text)]">.</span>
                </h1>
              </div>

              <p className="text-base sm:text-lg text-[var(--pub-text-secondary)] max-w-xl leading-relaxed">
                {profile.short_bio}
              </p>

              {/* Personal Metadata Pills */}
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-tech text-[var(--pub-text-secondary)]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pub-surface)] border border-[var(--pub-border)]">
                  <Code2 className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  <span>Teknik Informatika</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pub-surface)] border border-[var(--pub-border)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  <span>Indonesia</span>
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={profile.primary_cta_target || '#projects'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-display font-bold text-sm bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] transition-colors cursor-pointer"
                >
                  <FolderGit2 className="w-4 h-4" aria-hidden="true" />
                  <span>{profile.primary_cta_label || 'Lihat Proyek'}</span>
                </a>

                <a
                  href={profile.secondary_cta_target || '#contact'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-display font-bold text-sm bg-[var(--pub-surface)] hover:bg-[var(--pub-surface-soft)] text-[var(--pub-text)] border border-[var(--pub-border-strong)] transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>{profile.secondary_cta_label || 'Hubungi Saya'}</span>
                </a>
              </div>
            </div>

            {/* RIGHT: Personal Editorial Portrait Card */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[340px] sm:max-w-[380px]">
                {/* Crisp Offset Accent Frame */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-2.5 rounded-[2rem] border border-[var(--pub-border)] pointer-events-none"
                />

                <div className="relative rounded-3xl bg-[var(--pub-surface)] border border-[var(--pub-border-strong)] p-3.5 shadow-2xl overflow-hidden">
                  {/* Large Personal Portrait Photo */}
                  <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[var(--pub-surface-soft)] border border-[var(--pub-border)]">
                    <SafeImage
                      src={profile.profile_image_path}
                      alt={profile.display_name}
                      fill
                      sizes="(max-width: 640px) 340px, 380px"
                      priority
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                    {/* Bottom Name Overlay inside Portrait */}
                    <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2 text-[#F2F2EE]">
                      <div>
                        <p className="font-display font-extrabold text-lg leading-tight">
                          {profile.display_name}
                        </p>
                        <p className="font-mono-tech text-[11px] text-[#C8FF3D] mt-0.5">
                          Full-Stack Developer
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-xs border border-white/15 font-mono-tech text-[10px] text-[#F2F2EE]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C8FF3D] animate-pulse" />
                        Online
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll Cue to Page 2 Showcase */}
          {totalSlides > 0 && (
            <div className="mt-10 lg:mt-14 flex justify-center">
              <a
                href="#showcase"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] font-mono-tech text-[11px] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)] transition-colors"
              >
                <span>Gulir untuk pratinjau proyek</span>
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
          className="relative bg-[var(--pub-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)]"
        >
          <div
            className={
              enableStickyStage
                ? 'sticky top-0 h-screen flex flex-col justify-center overflow-hidden pt-16 pb-6'
                : 'py-16 sm:py-20'
            }
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col gap-5">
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
                    <span>Studi Kasus</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>

                  {totalSlides > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Proyek sebelumnya"
                        className="w-9 h-9 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] flex items-center justify-center text-[var(--pub-text)] transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Proyek berikutnya"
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

              {/* Widescreen Laptop / Desktop Frame (16:9 Uncropped!) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Device Screen (8 cols on desktop — true 16:9 widescreen!) */}
                <div className="lg:col-span-8">
                  <div className="relative mx-auto w-full">
                    {/* Laptop Lid Bezel */}
                    <div className="rounded-t-2xl sm:rounded-t-3xl rounded-b-xl bg-[#14141B] border-2 border-[#2D2D3A] p-2 sm:p-3 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.5)]">
                      {/* Top Browser / Window Chrome Strip */}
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

                      {/* True 16:9 Uncropped Screen Viewport */}
                      <div className="relative aspect-video w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#0B0B0F]">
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
                              aria-label={`Buka studi kasus ${currentProject.title}`}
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

                    {/* Sleek Laptop Chin / Base Lip */}
                    <div
                      aria-hidden="true"
                      className="mx-auto w-[92%] h-2.5 sm:h-3 rounded-b-2xl bg-gradient-to-b from-[#2A2A36] to-[#1A1A23] border-x border-b border-[#3A3A4A] flex items-center justify-center"
                    >
                      <div className="w-16 h-1 rounded-full bg-white/15" />
                    </div>
                  </div>
                </div>

                {/* Right Project Context & Selector Panel (4 cols) */}
                <div className="lg:col-span-4 flex flex-col justify-between gap-4">
                  <div className="rounded-2xl bg-[var(--pub-surface)] border border-[var(--pub-border)] p-5 sm:p-6 space-y-4">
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
                      <span>Buka Studi Kasus Lengkap</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>

                  {/* Quick Project Switcher Dots / Pills */}
                  {totalSlides > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {showcaseProjects.map((proj, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            aria-label={`Tampilkan ${proj.title}`}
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
