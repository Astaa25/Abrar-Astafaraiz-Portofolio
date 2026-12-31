'use client';

import React, { useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Experience } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  StickyHorizontalRail,
  HorizontalRailCard,
} from '@/components/ui/StickyHorizontalRail';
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
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface ParsedDate {
  month: number;
  year: number;
  sortVal: number;
  monthName: string;
  raw: string;
}

function parseExperienceDate(dateStr?: string | null): ParsedDate {
  if (!dateStr || dateStr.toLowerCase() === 'sekarang' || dateStr.toLowerCase() === 'present') {
    const curYear = new Date().getFullYear();
    const curMonth = new Date().getMonth() + 1;
    return {
      month: curMonth,
      year: curYear,
      sortVal: curYear * 12 + curMonth,
      monthName: MONTH_NAMES[curMonth - 1],
      raw: dateStr || 'Present',
    };
  }

  const parts = dateStr.trim().split(/\s+/);
  let month = 1;
  let hasMonth = false;
  let year = new Date().getFullYear();
  let hasYear = false;

  for (const part of parts) {
    const clean = part.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (MONTH_MAP[clean]) {
      month = MONTH_MAP[clean];
      hasMonth = true;
    } else if (/^\d{4}$/.test(clean)) {
      year = parseInt(clean, 10);
      hasYear = true;
    }
  }

  const formatted =
    hasMonth && hasYear
      ? `${MONTH_NAMES[month - 1]} ${year}`
      : hasYear
      ? `${year}`
      : dateStr;

  return {
    month,
    year,
    sortVal: year * 12 + month,
    monthName: MONTH_NAMES[month - 1] || 'January',
    raw: formatted,
  };
}

function getDurationText(startDate?: string, endDate?: string | null, isCurrent?: boolean) {
  const start = parseExperienceDate(startDate);
  if (!start.sortVal) return null;

  const endVal = isCurrent
    ? new Date().getFullYear() * 12 + (new Date().getMonth() + 1)
    : endDate
    ? parseExperienceDate(endDate).sortVal
    : 0;

  if (!endVal || endVal < start.sortVal) return null;
  const months = Math.max(1, endVal - start.sortVal + 1);
  if (months >= 12) {
    const yrs = Math.floor(months / 12);
    const rem = months % 12;
    return rem > 0 ? `${yrs} yr ${rem} mo` : `${yrs} ${yrs > 1 ? 'yrs' : 'yr'}`;
  }
  return `${months} ${months > 1 ? 'mos' : 'mo'}`;
}

function getRoleTier(position: string, organization: string) {
  const combined = `${position} ${organization}`.toLowerCase();
  const posLower = position.toLowerCase();

  if (
    posLower.includes('general secretary') ||
    posLower.includes('sekretaris umum') ||
    posLower.includes('president') ||
    posLower.includes('chair') ||
    posLower.includes('ketua') ||
    posLower.includes('treasurer')
  ) {
    return { label: 'Executive Board', accent: true };
  }
  if (
    posLower.includes('secretary') ||
    posLower.includes('sekretaris') ||
    posLower.includes('coordinator') ||
    posLower.includes('head') ||
    posLower.includes('lead')
  ) {
    return { label: 'Division Officer', accent: false };
  }
  if (posLower.includes('internship') || posLower.includes('intern') || posLower.includes('magang')) {
    return { label: 'Internship', accent: false };
  }
  if (
    combined.includes('high school') ||
    combined.includes('sma') ||
    combined.includes('smk') ||
    combined.includes('osis') ||
    combined.includes('mpk')
  ) {
    return { label: 'School Org', accent: false };
  }
  return { label: 'Member', accent: false };
}

export function ExperienceSection({
  experiences,
  title = 'Experience & Leadership',
  subtitle = 'Organizations & Roles',
}: ExperienceSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [filterType, setFilterType] = useState<'all' | 'current' | string>('all');
  const [sortMode, setSortMode] = useState<'featured' | 'desc' | 'asc'>('featured');

  const visibleExperiences = useMemo(
    () =>
      (experiences || []).filter(
        (e) =>
          e.is_visible !== false &&
          e.publication_status !== 'draft' &&
          e.publication_status !== 'archived'
      ),
    [experiences]
  );

  const enrichedExperiences = useMemo(() => {
    return visibleExperiences.map((exp, index) => {
      const startParsed = parseExperienceDate(exp.start_date);
      const endParsed = exp.is_current ? null : exp.end_date ? parseExperienceDate(exp.end_date) : null;
      const duration = getDurationText(exp.start_date, exp.end_date, exp.is_current);
      const roleTier = getRoleTier(exp.position, exp.organization);

      return {
        ...exp,
        effectiveOrder: exp.sort_order ?? index + 1,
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
      if (sortMode === 'featured') {
        if (a.effectiveOrder !== b.effectiveOrder) {
          return a.effectiveOrder - b.effectiveOrder;
        }
        return b.startParsed.sortVal - a.startParsed.sortVal;
      }
      if (sortMode === 'desc') {
        if (b.startParsed.sortVal !== a.startParsed.sortVal) {
          return b.startParsed.sortVal - a.startParsed.sortVal;
        }
        return a.effectiveOrder - b.effectiveOrder;
      }
      if (a.startParsed.sortVal !== b.startParsed.sortVal) {
        return a.startParsed.sortVal - b.startParsed.sortVal;
      }
      return a.effectiveOrder - b.effectiveOrder;
    });

    return result;
  }, [enrichedExperiences, filterType, sortMode]);

  if (visibleExperiences.length === 0) return null;

  const header = (
    <div className="mb-4 sm:mb-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="space-y-1">
          <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
            05 // {subtitle}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pub-text)]">
            {title}
          </h2>
        </div>

        {/* Compact Filter & Sort Controls (single scrollable row on mobile) */}
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 sm:py-1 rounded-lg font-mono-tech text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              filterType === 'all'
                ? 'bg-[var(--pub-accent)] text-[var(--pub-accent-ink)]'
                : 'bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)]'
            }`}
          >
            All
          </button>

          <button
            type="button"
            onClick={() => setFilterType('current')}
            className={`px-3 py-1.5 sm:py-1 rounded-lg font-mono-tech text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              filterType === 'current'
                ? 'bg-[var(--pub-accent)] text-[var(--pub-accent-ink)]'
                : 'bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            Current
          </button>

          {availableYears.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setFilterType(yr)}
              className={`px-3 py-1.5 sm:py-1 rounded-lg font-mono-tech text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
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
            onClick={() =>
              setSortMode((prev) =>
                prev === 'featured' ? 'desc' : prev === 'desc' ? 'asc' : 'featured'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded-lg font-mono-tech text-xs font-semibold border border-[var(--pub-border-strong)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] text-[var(--pub-text)] transition-colors cursor-pointer shrink-0"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" />
            <span>
              {sortMode === 'featured'
                ? 'Featured'
                : sortMode === 'desc'
                ? 'Newest'
                : 'Oldest'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  const ambientBackground = (
    <motion.div
      aria-hidden="true"
      animate={
        prefersReducedMotion
          ? undefined
          : { y: [-12, 16, -12], opacity: [0.32, 0.5, 0.32] }
      }
      transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      className="pointer-events-none absolute -bottom-24 right-1/4 w-[480px] h-[340px] rounded-full blur-[120px]"
      style={{
        background: 'radial-gradient(circle, var(--pub-accent-soft) 0%, transparent 70%)',
      }}
    />
  );

  return (
    <StickyHorizontalRail
      id="experience"
      header={header}
      bgClassName="bg-[var(--sec-experience-bg)]"
      ambientBackground={ambientBackground}
      measureKey={`${filterType}-${sortMode}-${processedExperiences.length}`}
    >
      {processedExperiences.map((exp, idx) => (
        <HorizontalRailCard
          key={exp.id}
          className="snap-start shrink-0 w-[84vw] max-w-[340px] sm:max-w-none sm:w-[410px] lg:w-[440px]"
        >
          <SpotlightCard className="h-full p-4 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4 relative hover:-translate-y-1">
            {/* Watermark Year */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-display font-extrabold text-6xl sm:text-7xl leading-none tracking-tighter text-[var(--pub-text)] opacity-[0.045] absolute top-3 right-4"
            >
              {exp.startParsed.year}
            </span>

            <div className="space-y-3 relative z-10">
              {/* Chapter Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] text-[var(--pub-text)]">
                  CH.{String(idx + 1).padStart(2, '0')}
                </span>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {exp.is_current && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] font-mono-tech text-[10px] font-bold uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                      Active
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono-tech text-[10px] font-semibold border ${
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
              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-[var(--pub-accent-text)] font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" aria-hidden="true" />
                  {exp.startParsed.raw} — {exp.is_current ? 'Present' : exp.endParsed?.raw || 'Completed'}
                </span>
                {exp.duration && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--pub-surface-soft)] text-[var(--pub-text-muted)] text-[10px]">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {exp.duration}
                  </span>
                )}
              </div>

              {/* Role & Organization */}
              <div className="flex items-start gap-2.5">
                {exp.logo_path && (
                  <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-[var(--pub-border)] bg-[var(--pub-surface-elevated)] shrink-0">
                    <SafeImage
                      src={exp.logo_path}
                      alt={exp.organization}
                      fill
                      sizes="40px"
                      className="object-contain p-1"
                    />
                  </div>
                )}
                <div className="space-y-0.5 min-w-0">
                  <h3 className="font-display text-lg font-extrabold leading-snug text-[var(--pub-text)] line-clamp-2">
                    {exp.position}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--pub-text-secondary)] flex items-center gap-1.5 line-clamp-1">
                    <Building2 className="w-3.5 h-3.5 text-[var(--pub-accent-text)] shrink-0" aria-hidden="true" />
                    <span className="truncate">{exp.organization}</span>
                  </p>
                </div>
              </div>

              {/* Description */}
              {exp.description && exp.description.trim().length > 2 && (
                <p className="text-xs text-[var(--pub-text-secondary)] leading-relaxed line-clamp-3">
                  {exp.description}
                </p>
              )}
            </div>

            {/* Key Contributions */}
            {exp.responsibilities && exp.responsibilities.length > 0 && (
              <div className="pt-3 border-t border-[var(--pub-border)] space-y-1.5 relative z-10">
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[var(--pub-text-muted)] block">
                  Key Contributions
                </span>
                <ul className="space-y-1.5">
                  {exp.responsibilities.slice(0, 3).map((resp, rIdx) => (
                    <li
                      key={rIdx}
                      className="flex items-start gap-2 text-[11px] sm:text-xs text-[var(--pub-text-secondary)]"
                    >
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[var(--pub-accent-text)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="leading-snug line-clamp-2">{resp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </SpotlightCard>
        </HorizontalRailCard>
      ))}
    </StickyHorizontalRail>
  );
}
