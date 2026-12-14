'use client';

import React, { useRef, useState } from 'react';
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
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderGit2,
  Mail,
  Wifi,
  BatteryFull,
  Signal,
} from 'lucide-react';

interface HeroSectionProps {
  profile: Profile;
  projects?: Project[];
}

export function HeroSection({ profile, projects = [] }: HeroSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const showcaseProjects = projects.filter((p) => p.is_visible !== false);
  const totalSlides = showcaseProjects.length;
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (totalSlides <= 1) return;
    // Map scroll progress 0..1 cleanly to slide index 0..(totalSlides - 1)
    const idx = Math.min(totalSlides - 1, Math.max(0, Math.floor(latest * totalSlides)));
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  });

  // Subtle hardware motion on desktop (disabled under prefers-reduced-motion)
  const phoneRotateY = useTransform(scrollYProgress, [0, 0.5, 1], [-5, 0, 5]);
  const phoneY = useTransform(scrollYProgress, [0, 1], [8, -8]);
  const progressBarScaleX = useTransform(scrollYProgress, [0, 1], [0.12, 1]);

  const currentProject = showcaseProjects[activeIndex] || null;

  const handlePrev = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? totalSlides - 1 : prev - 1));
  };

  const handleNext = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
  };

  // Dynamic scroll height on desktop proportional to number of projects (capped for smooth pacing)
  const desktopTrackClass =
    totalSlides >= 4 ? 'lg:min-h-[220vh]' : totalSlides >= 2 ? 'lg:min-h-[165vh]' : 'lg:min-h-screen';

  return (
    <section
      id="hero"
      ref={containerRef}
      className={`relative bg-[var(--pub-bg)] text-[var(--pub-text)] ink-grid-bg border-b border-[var(--pub-border)] ${desktopTrackClass}`}
    >
      {/* Subtle radial signal wash */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-60 dark:opacity-100"
        style={{
          background:
            'radial-gradient(60% 55% at 72% 18%, var(--pub-accent-soft) 0%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <div className="lg:sticky lg:top-0 lg:min-h-screen flex items-center pt-24 pb-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT COLUMN: Editorial Identity & Copy */}
            <div className="lg:col-span-7 flex flex-col items-start text-left space-y-6">
              {/* Top Signal Eyebrow */}
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-[var(--pub-border)] bg-[var(--pub-surface)]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--pub-accent-text)] opacity-60" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--pub-accent-text)]" />
                </span>
                <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--pub-text-secondary)]">
                  Pocket Lab // {profile.tagline}
                </span>
              </div>

              {/* Compact Identity Pill + Main Display Title */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="relative w-11 h-11 rounded-full overflow-hidden border border-[var(--pub-border-strong)] bg-[var(--pub-surface-soft)] shrink-0">
                    <SafeImage
                      src={profile.profile_image_path}
                      alt={profile.display_name}
                      fill
                      sizes="44px"
                      priority
                      className="object-cover"
                    />
                  </div>
                  <div className="leading-tight">
                    <p className="font-display font-bold text-sm text-[var(--pub-text)]">
                      {profile.display_name}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[var(--pub-accent-text)] font-medium">
                      {profile.headline}
                    </p>
                  </div>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] xl:text-[4rem] font-extrabold tracking-[-0.03em] leading-[1.04] text-[var(--pub-text)]">
                  Merancang sistem web yang{' '}
                  <span className="inline-block px-2 py-0.5 rounded-xl bg-[var(--pub-accent)] text-[var(--pub-accent-ink)]">
                    tajam
                  </span>{' '}
                  &amp; siap produksi.
                </h1>

                <p className="text-base sm:text-lg text-[var(--pub-text-secondary)] max-w-xl leading-relaxed">
                  {profile.short_bio}
                </p>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={profile.primary_cta_target || '#projects'}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-bold text-sm bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] transition-colors cursor-pointer"
                >
                  <FolderGit2 className="w-4 h-4" aria-hidden="true" />
                  <span>{profile.primary_cta_label || 'Lihat Proyek'}</span>
                </a>

                <a
                  href={profile.secondary_cta_target || '#contact'}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-bold text-sm bg-[var(--pub-surface)] hover:bg-[var(--pub-surface-soft)] text-[var(--pub-text)] border border-[var(--pub-border-strong)] transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>{profile.secondary_cta_label || 'Hubungi Saya'}</span>
                </a>
              </div>

              {/* Scroll-Synced Project Readout Bar */}
              {totalSlides > 0 && currentProject && (
                <div className="w-full max-w-xl pt-4 border-t border-[var(--pub-border)] space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--pub-text-muted)] block">
                        Now Previewing • {String(activeIndex + 1).padStart(2, '0')} /{' '}
                        {String(totalSlides).padStart(2, '0')}
                      </span>
                      <Link
                        href={`/projects/${currentProject.slug}`}
                        className="group inline-flex items-center gap-1.5 font-display font-bold text-sm sm:text-base text-[var(--pub-text)] hover:text-[var(--pub-accent-text)] transition-colors truncate max-w-full"
                      >
                        <span className="truncate">{currentProject.title}</span>
                        <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>

                    {totalSlides > 1 && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label="Proyek sebelumnya di Pocket Lab"
                          className="w-8 h-8 rounded-lg border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] flex items-center justify-center text-[var(--pub-text)] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label="Proyek berikutnya di Pocket Lab"
                          className="w-8 h-8 rounded-lg border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] flex items-center justify-center text-[var(--pub-text)] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Desktop Scroll Progress Track */}
                  <div className="hidden lg:block h-1 w-full rounded-full bg-[var(--pub-surface-soft)] overflow-hidden">
                    <motion.div
                      className="h-full origin-left bg-[var(--pub-accent-text)]"
                      style={prefersReducedMotion ? { scaleX: (activeIndex + 1) / totalSlides } : { scaleX: progressBarScaleX }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Pocket Lab CSS/SVG Phone Mockup */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center">
              <motion.div
                style={
                  prefersReducedMotion
                    ? undefined
                    : { rotateY: phoneRotateY, y: phoneY, perspective: 1000 }
                }
                className="relative w-[276px] sm:w-[308px] lg:w-[324px] select-none"
              >
                {/* Decorative corner technical coordinates */}
                <div
                  className="hidden sm:flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-widest text-[var(--pub-text-muted)] mb-2.5 px-1"
                  aria-hidden="true"
                >
                  <span>LAB.VIEWPORT</span>
                  <span>SCROLL TO INSPECT ↓</span>
                </div>

                {/* Hardware Chassis */}
                <div className="relative rounded-[2.6rem] p-[10px] bg-[#16161D] dark:bg-[#1E1E28] border border-[#343444] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)]">
                  {/* Side Hardware Buttons (SVG/CSS detail) */}
                  <div
                    className="absolute -left-[3px] top-24 w-[3px] h-9 rounded-l-sm bg-[#2E2E3C]"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute -left-[3px] top-36 w-[3px] h-14 rounded-l-sm bg-[#2E2E3C]"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute -right-[3px] top-28 w-[3px] h-16 rounded-r-sm bg-[#2E2E3C]"
                    aria-hidden="true"
                  />

                  {/* Inner Screen Glass */}
                  <div className="relative rounded-[2.05rem] overflow-hidden bg-[#0E0E14] text-[#F2F2EE] aspect-[9/17.5] flex flex-col border border-white/10">
                    {/* Status Bar + Dynamic Island */}
                    <div className="relative z-20 flex items-center justify-between px-5 pt-3 pb-2 text-[10px] font-mono-tech text-[#F2F2EE]/80">
                      <span>09:41</span>
                      <div
                        className="w-20 h-5 rounded-full bg-black border border-white/10 flex items-center justify-end px-2"
                        aria-hidden="true"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#1C2A3A] ring-1 ring-white/15" />
                      </div>
                      <div className="flex items-center gap-1" aria-hidden="true">
                        <Signal className="w-3 h-3" />
                        <Wifi className="w-3 h-3" />
                        <BatteryFull className="w-3.5 h-3.5 text-[#C8FF3D]" />
                      </div>
                    </div>

                    {/* Screen Viewport Content */}
                    <div className="relative flex-1 flex flex-col justify-between p-3.5 overflow-hidden">
                      <AnimatePresence mode="wait">
                        {currentProject ? (
                          <motion.div
                            key={currentProject.id}
                            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -14 }}
                            transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: 'easeOut' }}
                            className="flex-1 flex flex-col justify-between gap-3"
                          >
                            {/* Mini App Top Bar */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-tech text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#C8FF3D]/15 text-[#C8FF3D] border border-[#C8FF3D]/30 truncate">
                                {currentProject.category}
                              </span>
                              <span className="font-mono-tech text-[10px] text-[#9A9AA8]">
                                {currentProject.year}
                              </span>
                            </div>

                            {/* Cover Frame */}
                            <Link
                              href={`/projects/${currentProject.slug}`}
                              className="group relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-white/12 bg-[#16161F] block"
                            >
                              <SafeImage
                                src={currentProject.cover_image_path}
                                alt={currentProject.title}
                                fill
                                sizes="(max-width: 640px) 260px, 300px"
                                priority={activeIndex === 0}
                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 text-[10px] font-mono-tech text-[#C8FF3D] border border-white/15">
                                Case Study
                                <ArrowUpRight className="w-3 h-3" />
                              </span>
                            </Link>

                            {/* Project Info inside phone */}
                            <div className="space-y-2">
                              <h2 className="font-display font-bold text-base leading-snug text-[#F2F2EE] line-clamp-2">
                                {currentProject.title}
                              </h2>
                              <p className="text-[11px] leading-relaxed text-[#B4B4C0] line-clamp-2">
                                {currentProject.short_description}
                              </p>

                              {/* Mini tech chips */}
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {currentProject.technologies.slice(0, 3).map((tech, idx) => (
                                  <span
                                    key={idx}
                                    className="font-mono-tech text-[10px] px-2 py-0.5 rounded-md bg-white/8 text-[#E2E2EA] border border-white/10"
                                  >
                                    {tech}
                                  </span>
                                ))}
                                {currentProject.technologies.length > 3 && (
                                  <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded-md text-[#9A9AA8]">
                                    +{currentProject.technologies.length - 3}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Phone Footer Action */}
                            <Link
                              href={`/projects/${currentProject.slug}`}
                              className="w-full py-2.5 px-3 rounded-xl bg-[#C8FF3D] hover:bg-[#D6FF6B] text-[#0B0B0F] font-display font-bold text-xs flex items-center justify-between transition-colors"
                            >
                              <span>Buka Studi Kasus</span>
                              <ArrowUpRight className="w-4 h-4" />
                            </Link>
                          </motion.div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-2">
                            <span className="font-mono-tech text-xs text-[#C8FF3D]">POCKET LAB</span>
                            <p className="text-xs text-[#A0A0AE]">
                              Belum ada proyek aktif yang dipublikasikan.
                            </p>
                          </div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Home Indicator Bar */}
                    <div className="pb-2 pt-1 flex justify-center" aria-hidden="true">
                      <div className="w-24 h-1 rounded-full bg-white/30" />
                    </div>
                  </div>
                </div>

                {/* Slide Selector Dots */}
                {totalSlides > 1 && (
                  <div className="mt-4 flex items-center justify-center gap-1.5">
                    {showcaseProjects.map((proj, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={`Tampilkan ${proj.title} di Pocket Lab`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            isActive
                              ? 'w-7 bg-[var(--pub-accent-text)]'
                              : 'w-2 bg-[var(--pub-border-strong)] hover:bg-[var(--pub-text-muted)]'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
