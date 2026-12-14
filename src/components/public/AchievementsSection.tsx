'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Achievement } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  Award,
  Calendar,
  ExternalLink,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from 'lucide-react';

interface AchievementsSectionProps {
  achievements: Achievement[];
  title?: string;
  subtitle?: string;
}

export function AchievementsSection({
  achievements,
  title = 'Sertifikat & Pencapaian',
  subtitle = 'Credential Stack',
}: AchievementsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const visibleItems = (achievements || []).filter((a) => a.is_visible !== false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxItem, setLightboxItem] = useState<Achievement | null>(null);

  if (visibleItems.length === 0) return null;

  const safeIndex = activeIndex < visibleItems.length ? activeIndex : 0;
  const activeItem = visibleItems[safeIndex];
  const nextItem1 = visibleItems.length > 1 ? visibleItems[(safeIndex + 1) % visibleItems.length] : null;
  const nextItem2 = visibleItems.length > 2 ? visibleItems[(safeIndex + 2) % visibleItems.length] : null;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? visibleItems.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === visibleItems.length - 1 ? 0 : prev + 1));
  };

  return (
    <section
      id="achievements"
      className="py-20 sm:py-24 bg-[var(--pub-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Deck Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="space-y-2">
            <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
              04 // {subtitle}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
              <strong className="text-[var(--pub-text)]">
                {String(safeIndex + 1).padStart(2, '0')}
              </strong>{' '}
              / {String(visibleItems.length).padStart(2, '0')}
            </span>

            {visibleItems.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Sertifikat sebelumnya"
                  className="w-10 h-10 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] flex items-center justify-center text-[var(--pub-text)] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Sertifikat berikutnya"
                  className="w-10 h-10 rounded-xl bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Layered Credential Deck Stage */}
        <div className="relative pb-6">
          {/* Background Peeking Stack Layers */}
          {nextItem2 && (
            <div
              aria-hidden="true"
              className="hidden md:block absolute inset-x-10 bottom-0 h-12 rounded-2xl bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] opacity-55 translate-y-2"
            />
          )}
          {nextItem1 && (
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-x-5 bottom-2 h-12 rounded-2xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] opacity-80 translate-y-1"
            />
          )}

          {/* Front Active Certificate Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeItem.id}-${safeIndex}`}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: 'easeOut' }}
              className="relative z-10"
            >
              <SpotlightCard className="p-5 sm:p-7 lg:p-8 shadow-lg">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                  {/* Certificate Photo Showcase (Left 6 cols) */}
                  <div className="lg:col-span-6">
                    <div className="group/cert relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--pub-border-strong)] bg-[var(--pub-surface-soft)]">
                      <SafeImage
                        src={activeItem.image_path}
                        alt={`Sertifikat ${activeItem.title}`}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        fallbackLabel={activeItem.title}
                        className="object-cover transition-transform duration-500 group-hover/cert:scale-[1.03]"
                      />
                      {activeItem.image_path && (
                        <button
                          type="button"
                          onClick={() => setLightboxItem(activeItem)}
                          aria-label={`Perbesar foto sertifikat ${activeItem.title}`}
                          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0B0F]/80 hover:bg-[#0B0B0F] text-[#F2F2EE] font-mono-tech text-[11px] backdrop-blur-xs border border-white/15 transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5 text-[#C8FF3D]" />
                          <span>Lihat Foto</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Certificate Metadata & Details (Right 6 cols) */}
                  <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25 font-mono-tech text-[11px] font-bold text-[var(--pub-accent-text)] uppercase">
                          {activeItem.category.toLowerCase() === 'award' ? (
                            <Award className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {activeItem.category}
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] font-mono-tech text-[11px] text-[var(--pub-text-secondary)]">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          {activeItem.achievement_date}
                        </span>
                      </div>

                      <h3 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight text-[var(--pub-text)]">
                        {activeItem.title}
                      </h3>

                      <p className="font-mono-tech text-xs sm:text-sm font-semibold text-[var(--pub-accent-text)]">
                        {activeItem.organizer}
                      </p>

                      <p className="text-sm text-[var(--pub-text-secondary)] leading-relaxed">
                        {activeItem.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[var(--pub-border)] flex flex-wrap items-center justify-between gap-3">
                      {activeItem.verification_url ? (
                        <a
                          href={activeItem.verification_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] font-display font-bold text-xs transition-colors"
                        >
                          <span>Verifikasi Kredensial</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="font-mono-tech text-[11px] text-[var(--pub-text-muted)]">
                          Kredensial terarsip di CMS
                        </span>
                      )}

                      {activeItem.image_path && (
                        <button
                          type="button"
                          onClick={() => setLightboxItem(activeItem)}
                          className="font-mono-tech text-xs text-[var(--pub-text-secondary)] hover:text-[var(--pub-accent-text)] underline underline-offset-4 cursor-pointer"
                        >
                          Perbesar Sertifikat
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Interactive Thumbnail Strip for Quick Stack Navigation */}
        {visibleItems.length > 1 && (
          <div className="mt-6 flex gap-3 overflow-x-auto pb-2 no-scrollbar">
            {visibleItems.map((item, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={`${item.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`group/thumb shrink-0 w-56 sm:w-64 p-2.5 rounded-xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--pub-surface)] border-[var(--pub-accent-text)] shadow-sm'
                      : 'bg-[var(--pub-surface-elevated)] border-[var(--pub-border)] opacity-75 hover:opacity-100 hover:border-[var(--pub-border-strong)]'
                  }`}
                >
                  <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] shrink-0">
                    <SafeImage
                      src={item.image_path}
                      alt={item.title}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-xs text-[var(--pub-text)] truncate">
                      {item.title}
                    </p>
                    <p className="font-mono-tech text-[10px] text-[var(--pub-text-muted)] truncate mt-0.5">
                      {item.achievement_date} · {item.organizer}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Certificate Photo Lightbox */}
      {lightboxItem && lightboxItem.image_path && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto sertifikat ${lightboxItem.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl bg-[var(--pub-surface)] border border-[var(--pub-border-strong)] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--pub-border)]">
              <div className="min-w-0 pr-4">
                <p className="font-display font-bold text-sm text-[var(--pub-text)] truncate">
                  {lightboxItem.title}
                </p>
                <p className="font-mono-tech text-[11px] text-[var(--pub-text-muted)] truncate">
                  {lightboxItem.organizer} • {lightboxItem.achievement_date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Tutup pratinjau sertifikat"
                className="p-2 rounded-lg text-[var(--pub-text-secondary)] hover:bg-[var(--pub-surface-soft)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative aspect-[16/10] w-full bg-[#0B0B0F]">
              <SafeImage
                src={lightboxItem.image_path}
                alt={lightboxItem.title}
                fill
                sizes="(max-width: 1024px) 100vw, 900px"
                className="object-contain p-2"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
