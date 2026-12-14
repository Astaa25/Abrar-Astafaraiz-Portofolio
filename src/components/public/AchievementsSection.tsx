'use client';

import React, { useState } from 'react';
import { Achievement } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { SafeImage } from '@/components/ui/SafeImage';
import { StickyHorizontalRail } from '@/components/ui/StickyHorizontalRail';
import { Award, Calendar, ShieldCheck, Maximize2, X } from 'lucide-react';

interface AchievementsSectionProps {
  achievements: Achievement[];
  title?: string;
  subtitle?: string;
}

export function AchievementsSection({
  achievements,
  title = 'Certificates & Awards',
  subtitle = 'Credentials & Honors',
}: AchievementsSectionProps) {
  const visibleItems = (achievements || []).filter((a) => a.is_visible !== false);
  const [lightboxItem, setLightboxItem] = useState<Achievement | null>(null);

  if (visibleItems.length === 0) return null;

  const header = (
    <div className="mb-4 sm:mb-5 space-y-1">
      <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
        04 // {subtitle}
      </span>
      <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pub-text)]">
        {title}
      </h2>
    </div>
  );

  return (
    <>
      <StickyHorizontalRail
        id="achievements"
        header={header}
        measureKey={visibleItems.length}
      >
        {visibleItems.map((item, idx) => (
          <div
            key={`${item.id}-${idx}`}
            className="snap-start shrink-0 w-[82vw] sm:w-[360px] lg:w-[400px]"
          >
            <SpotlightCard className="h-full p-4 flex flex-col justify-between gap-3 hover:-translate-y-1">
              <div className="space-y-3">
                {/* Certificate Photo Showcase */}
                <div className="group/cert relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--pub-border-strong)] bg-[var(--pub-surface-soft)]">
                  <SafeImage
                    src={item.image_path}
                    alt={`Certificate: ${item.title}`}
                    fill
                    sizes="(max-width: 768px) 82vw, 400px"
                    fallbackLabel={item.title}
                    className="object-cover transition-transform duration-500 group-hover/cert:scale-[1.03]"
                  />
                  {item.image_path && (
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      aria-label={`Zoom certificate photo for ${item.title}`}
                      className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0B0F]/80 hover:bg-[#0B0B0F] text-[#F2F2EE] font-mono-tech text-[10px] backdrop-blur-xs border border-white/15 transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3 text-[#C8FF3D]" />
                      <span>View Photo</span>
                    </button>
                  )}
                </div>

                {/* Category & Date */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25 font-mono-tech text-[10px] font-bold text-[var(--pub-accent-text)] uppercase">
                    {item.category.toLowerCase() === 'award' ? (
                      <Award className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                    )}
                    {item.category}
                  </span>

                  <span className="inline-flex items-center gap-1 font-mono-tech text-[11px] text-[var(--pub-text-muted)]">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    {item.achievement_date}
                  </span>
                </div>

                {/* Title, Organizer, Description */}
                <div className="space-y-1">
                  <h3 className="font-display text-base sm:text-lg font-extrabold leading-snug text-[var(--pub-text)] line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="font-mono-tech text-[11px] font-semibold text-[var(--pub-accent-text)] truncate">
                    {item.organizer}
                  </p>
                  <p className="text-xs text-[var(--pub-text-secondary)] leading-relaxed line-clamp-2 pt-0.5">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[var(--pub-border)] flex items-center justify-between font-mono-tech text-[11px] text-[var(--pub-text-muted)]">
                <span>#{String(idx + 1).padStart(2, '0')}</span>
                {item.image_path && (
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="text-[var(--pub-text-secondary)] hover:text-[var(--pub-accent-text)] transition-colors cursor-pointer"
                  >
                    Zoom Photo
                  </button>
                )}
              </div>
            </SpotlightCard>
          </div>
        ))}
      </StickyHorizontalRail>

      {/* Fullscreen Certificate Photo Lightbox */}
      {lightboxItem && lightboxItem.image_path && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Certificate preview: ${lightboxItem.title}`}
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
                aria-label="Close certificate preview"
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
    </>
  );
}
