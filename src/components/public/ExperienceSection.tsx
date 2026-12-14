'use client';

import React, { useState, useMemo } from 'react';
import { Experience } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { SafeImage } from '@/components/ui/SafeImage';
import { StickyHorizontalRail } from '@/components/ui/StickyHorizontalRail';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowUpDown,
} from 'lucide-react';

interface ExperienceSectionProps {
  experiences: Experience[];
  title?: string;
  subtitle?: string;
}

const MONTH_MAP: Record<string, number> = {
  januari: 1, jan: 1, january: 1,
  februari: 2, feb: 2, february: 2,
  maret: 3, mar: 3, march: 3,
  april: 4, apr: 4,
  mei: 5, may: 5,
  juni: 6, jun: 6, june: 6,
  juli: 7, jul: 7, july: 7,
  agustus: 8, agu: 8, aug: 8, august: 8,
  september: 9, sep: 9,
  oktober: 10, okt: 10, oct: 10, october: 10,
  november: 11, nov: 11,
  desember: 12, des: 12, dec: 12, december: 12,
};

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

interface ParsedDate {
  month: number;
  year: number;
  sortVal: number;
  monthName: string;
  raw: string;
}

function parseExperienceDate(dateStr?: string | null): ParsedDate {
  if (!dateStr || dateStr.toLowerCase() === 'sekarang') {
    const curYear = new Date().getFullYear();
    const curMonth = new Date().getMonth() + 1;
    return {
      month: curMonth,
      year: curYear,
      sortVal: curYear * 12 + curMonth,
      monthName: MONTH_NAMES[curMonth - 1],
      raw: dateStr || 'Sekarang',
    };
  }

  const parts = dateStr.trim().split(/\s+/);
  let month = 1;
  let year = new Date().getFullYear();

  for (const part of parts) {
    const clean = part.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (MONTH_MAP[clean]) {
      month = MONTH_MAP[clean];
    } else if (/^\d{4}$/.test(clean)) {
      year = parseInt(clean, 10);
    }
  }

  return {
    month,
    year,
    sortVal: year * 12 + month,
    monthName: MONTH_NAMES[month - 1] || 'Januari',
    raw: dateStr,
  };
}

function getDurationText(startDate?: string, endDate?: string | null, isCurrent?: boolean) {
  const start = parseExperienceDate(startDate);
  if (!start.sortVal) return null;

  if (isCurrent) {
    const now = new Date();
    const currentSort = now.getFullYear() * 12 + (now.getMonth() + 1);
    const months = Math.max(1, currentSort - start.sortVal + 1);
    if (months >= 12) {
      const yrs = Math.floor(months / 12);
      const rem = months % 12;
      return rem > 0 ? `${yrs} Thn ${rem} Bln` : `${yrs} Tahun`;
    }
    return `${months} Bulan`;
  }

  if (endDate) {
    const end = parseExperienceDate(endDate);
    if (end.sortVal && end.sortVal >= start.sortVal) {
      const months = Math.max(1, end.sortVal - start.sortVal + 1);
      if (months >= 12) {
        const yrs = Math.floor(months / 12);
        const rem = months % 12;
        return rem > 0 ? `${yrs} Thn ${rem} Bln` : `${yrs} Tahun`;
      }
      return `${months} Bulan`;
    }
  }

  return null;
}

function getRoleTier(position: string, organization: string) {
  const combined = `${position} ${organization}`.toLowerCase();
  const posLower = position.toLowerCase();

  if (
    posLower.includes('sekretaris umum') ||
    posLower.includes('ketua umum') ||
    posLower.includes('ketua') ||
    posLower.includes('wakil ketua') ||
    posLower.includes('bendahara umum')
  ) {
    return { label: 'BPH Inti', accent: true };
  }
  if (
    posLower.includes('sekretaris') ||
    posLower.includes('koordinator') ||
    posLower.includes('kepala') ||
    posLower.includes('bendahara')
  ) {
    return { label: 'Pengurus Divisi', accent: false };
  }
  if (posLower.includes('internship') || posLower.includes('magang')) {
    return { label: 'Magang / Internship', accent: false };
  }
  if (
    combined.includes('sma') ||
    combined.includes('smk') ||
    combined.includes('man ') ||
    combined.includes('osis') ||
    combined.includes('mpk') ||
    combined.includes('pramuka') ||
    combined.includes('rohis')
  ) {
    return { label: 'Organisasi Sekolah', accent: false };
  }
  return { label: 'Anggota Aktif', accent: false };
}

export function ExperienceSection({
  experiences,
  title = 'Pengalaman & Organisasi',
  subtitle = 'Riwayat Organisasi & Kepemimpinan',
}: ExperienceSectionProps) {
  const [filterType, setFilterType] = useState<'all' | 'current' | string>('all');
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');

  const visibleExperiences = useMemo(
    () => (experiences || []).filter((e) => e.is_visible !== false),
    [experiences]
  );

  const enrichedExperiences = useMemo(() => {
    return visibleExperiences.map((exp) => {
      const startParsed = parseExperienceDate(exp.start_date);
      const endParsed = exp.is_current ? null : parseExperienceDate(exp.end_date);
      const duration = getDurationText(exp.start_date, exp.end_date, exp.is_current);
      const roleTier = getRoleTier(exp.position, exp.organization);

      return {
        ...exp,
        startParsed,
        endParsed,
        duration,
        roleTier,
      };
    });
  }, [visibleExperiences]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    enrichedExperiences.forEach((e) => {
      if (e.startParsed.year) years.add(e.startParsed.year.toString());
      if (e.endParsed?.year) years.add(e.endParsed.year.toString());
    });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [enrichedExperiences]);

  const processedExperiences = useMemo(() => {
    let result = [...enrichedExperiences];

    if (filterType === 'current') {
      result = result.filter((e) => e.is_current);
    } else if (filterType !== 'all') {
      const yr = Number(filterType);
      result = result.filter(
        (e) => e.startParsed.year === yr || (e.endParsed && e.endParsed.year === yr)
      );
    }

    result.sort((a, b) => {
      return sortDirection === 'desc'
        ? b.startParsed.sortVal - a.startParsed.sortVal
        : a.startParsed.sortVal - b.startParsed.sortVal;
    });

    return result;
  }, [enrichedExperiences, filterType, sortDirection]);

  if (visibleExperiences.length === 0) return null;

  const header = (
    <div className="mb-6 sm:mb-8 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
            05 // {subtitle}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
            {title}
          </h2>
        </div>

        {/* Compact Filter & Sort Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg font-mono-tech text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'all'
                ? 'bg-[var(--pub-accent)] text-[var(--pub-accent-ink)]'
                : 'bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)]'
            }`}
          >
            Semua
          </button>

          <button
            type="button"
            onClick={() => setFilterType('current')}
            className={`px-3 py-1.5 rounded-lg font-mono-tech text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              filterType === 'current'
                ? 'bg-[var(--pub-accent)] text-[var(--pub-accent-ink)]'
                : 'bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            Sekarang
          </button>

          {availableYears.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setFilterType(yr)}
              className={`px-3 py-1.5 rounded-lg font-mono-tech text-xs font-semibold transition-colors cursor-pointer ${
                filterType === yr
                  ? 'bg-[var(--pub-accent)] text-[var(--pub-accent-ink)]'
                  : 'bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)]'
              }`}
            >
              {yr}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono-tech text-xs font-semibold border border-[var(--pub-border-strong)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] text-[var(--pub-text)] transition-colors cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" />
            <span>{sortDirection === 'desc' ? 'Terbaru' : 'Terlama'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <StickyHorizontalRail
      id="experience"
      header={header}
      measureKey={`${filterType}-${sortDirection}-${processedExperiences.length}`}
    >
      {processedExperiences.map((exp, idx) => (
        <div
          key={exp.id}
          className="snap-start shrink-0 w-[86vw] sm:w-[430px] lg:w-[470px]"
        >
          <SpotlightCard className="h-full p-6 sm:p-7 flex flex-col justify-between gap-5 relative">
            {/* Giant Watermark Year */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-display font-extrabold text-7xl sm:text-8xl leading-none tracking-tighter text-[var(--pub-text)] opacity-[0.045] absolute top-3 right-4"
            >
              {exp.startParsed.year}
            </span>

            <div className="space-y-4 relative z-10">
              {/* Chapter Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] text-[var(--pub-text)]">
                  CH.{String(idx + 1).padStart(2, '0')}
                </span>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {exp.is_current && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] font-mono-tech text-[10px] font-bold uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                      Berjalan
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-full font-mono-tech text-[10px] font-semibold border ${
                      exp.roleTier.accent
                        ? 'bg-[var(--pub-accent-soft)] text-[var(--pub-accent-text)] border-[var(--pub-accent-text)]/30'
                        : 'bg-[var(--pub-surface-elevated)] text-[var(--pub-text-secondary)] border-[var(--pub-border)]'
                    }`}
                  >
                    {exp.roleTier.label}
                  </span>
                </div>
              </div>

              {/* Period & Duration */}
              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs text-[var(--pub-accent-text)] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {exp.start_date} — {exp.is_current ? 'Sekarang' : exp.end_date || 'Selesai'}
                </span>
                {exp.duration && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--pub-surface-soft)] text-[var(--pub-text-muted)] text-[11px]">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {exp.duration}
                  </span>
                )}
              </div>

              {/* Role & Organization */}
              <div className="flex items-start gap-3">
                {exp.logo_path && (
                  <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-[var(--pub-border)] bg-[var(--pub-surface-elevated)] shrink-0">
                    <SafeImage
                      src={exp.logo_path}
                      alt={exp.organization}
                      fill
                      sizes="44px"
                      className="object-contain p-1"
                    />
                  </div>
                )}
                <div className="space-y-1 min-w-0">
                  <h3 className="font-display text-xl font-extrabold leading-snug text-[var(--pub-text)]">
                    {exp.position}
                  </h3>
                  <p className="text-xs sm:text-sm font-semibold text-[var(--pub-text-secondary)] flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[var(--pub-accent-text)] shrink-0" aria-hidden="true" />
                    <span>{exp.organization}</span>
                  </p>
                </div>
              </div>

              {/* Description */}
              {exp.description && (
                <p className="text-xs sm:text-sm text-[var(--pub-text-secondary)] leading-relaxed whitespace-pre-line line-clamp-4">
                  {exp.description}
                </p>
              )}
            </div>

            {/* Responsibilities Checklist */}
            {exp.responsibilities && exp.responsibilities.length > 0 && (
              <div className="pt-4 border-t border-[var(--pub-border)] space-y-2 relative z-10">
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--pub-text-muted)] block">
                  Kontribusi Utama
                </span>
                <ul className="space-y-1.5">
                  {exp.responsibilities.slice(0, 4).map((resp, rIdx) => (
                    <li
                      key={rIdx}
                      className="flex items-start gap-2 text-xs text-[var(--pub-text-secondary)]"
                    >
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[var(--pub-accent-text)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="leading-snug">{resp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </SpotlightCard>
        </div>
      ))}
    </StickyHorizontalRail>
  );
}
