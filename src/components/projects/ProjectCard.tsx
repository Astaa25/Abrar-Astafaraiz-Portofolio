'use client';

import React from 'react';
import Link from 'next/link';
import { Project } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { SafeImage } from '@/components/ui/SafeImage';
import { ArrowUpRight, Calendar, Star } from 'lucide-react';

interface ProjectCardProps {
  project: Project;
  index: number;
  variant?: 'featured' | 'standard';
}

export function ProjectCard({ project, index, variant = 'standard' }: ProjectCardProps) {
  const numLabel = String(index + 1).padStart(2, '0');

  if (variant === 'featured') {
    return (
      <SpotlightCard className="h-full p-5 sm:p-6 lg:p-7">
        <Link
          href={`/projects/${project.slug}`}
          className="group grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-center h-full focus:outline-none"
        >
          {/* Large Featured Visual (7 cols) */}
          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--pub-border-strong)] bg-[var(--pub-surface-soft)]">
              <SafeImage
                src={project.cover_image_path}
                alt={project.title}
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                fallbackLabel={project.title}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] font-mono-tech text-[11px] font-bold uppercase">
                  <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                  Featured Case Study
                </span>
              </div>
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0B0F]/80 text-[#F2F2EE] font-mono-tech text-[11px] border border-white/15 backdrop-blur-xs">
                <Calendar className="w-3 h-3 text-[#C8FF3D]" aria-hidden="true" />
                {project.year}
              </span>
            </div>
          </div>

          {/* Editorial Copy (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 font-mono-tech text-xs">
                <span className="text-[var(--pub-accent-text)] font-bold uppercase tracking-wider">
                  {project.category}
                </span>
                <span className="text-[var(--pub-text-muted)]">CASE #{numLabel}</span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight text-[var(--pub-text)] group-hover:text-[var(--pub-accent-text)] transition-colors">
                {project.title}
              </h3>

              <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed line-clamp-3">
                {project.short_description}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {project.technologies.slice(0, 5).map((tech, i) => (
                  <span
                    key={i}
                    className="font-mono-tech text-[11px] px-2.5 py-1 rounded-lg bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)]"
                  >
                    {tech}
                  </span>
                ))}
                {project.technologies.length > 5 && (
                  <span className="font-mono-tech text-[11px] px-2 py-1 rounded-lg text-[var(--pub-text-muted)]">
                    +{project.technologies.length - 5}
                  </span>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--pub-border)] flex items-center justify-between">
              <span className="font-display font-bold text-sm text-[var(--pub-text)] group-hover:text-[var(--pub-accent-text)] transition-colors">
                Baca Studi Kasus Lengkap
              </span>
              <span className="w-10 h-10 rounded-xl bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] flex items-center justify-center transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </Link>
      </SpotlightCard>
    );
  }

  return (
    <SpotlightCard className="h-full p-4 sm:p-5">
      <Link
        href={`/projects/${project.slug}`}
        className="group flex flex-col h-full justify-between gap-4 focus:outline-none"
      >
        <div className="space-y-3.5">
          {/* Cover Frame */}
          <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[var(--pub-border)] bg-[var(--pub-surface-soft)]">
            <SafeImage
              src={project.cover_image_path}
              alt={project.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              fallbackLabel={project.title}
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {project.is_featured && (
              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] font-mono-tech text-[10px] font-bold uppercase">
                Featured
              </span>
            )}
            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B0B0F]/75 text-[#F2F2EE] font-mono-tech text-[10px] border border-white/15 backdrop-blur-xs">
              {project.year}
            </span>
          </div>

          {/* Meta Row */}
          <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px]">
            <span className="text-[var(--pub-accent-text)] font-semibold uppercase tracking-wider truncate">
              {project.category}
            </span>
            <span className="text-[var(--pub-text-muted)] shrink-0">#{numLabel}</span>
          </div>

          {/* Title & Summary */}
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-extrabold leading-snug text-[var(--pub-text)] group-hover:text-[var(--pub-accent-text)] transition-colors line-clamp-2">
              {project.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--pub-text-secondary)] leading-relaxed line-clamp-2">
              {project.short_description}
            </p>
          </div>
        </div>

        <div className="space-y-3.5 pt-2">
          {/* Tech Chips */}
          <div className="flex flex-wrap gap-1.5">
            {project.technologies.slice(0, 3).map((tech, i) => (
              <span
                key={i}
                className="font-mono-tech text-[10px] px-2 py-0.5 rounded-md bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)]"
              >
                {tech}
              </span>
            ))}
            {project.technologies.length > 3 && (
              <span className="font-mono-tech text-[10px] px-1.5 py-0.5 text-[var(--pub-text-muted)]">
                +{project.technologies.length - 3}
              </span>
            )}
          </div>

          {/* Footer Link Indicator */}
          <div className="pt-3 border-t border-[var(--pub-border)] flex items-center justify-between">
            <span className="font-mono-tech text-xs font-semibold text-[var(--pub-text)] group-hover:text-[var(--pub-accent-text)] transition-colors">
              Buka Studi Kasus
            </span>
            <ArrowUpRight className="w-4 h-4 text-[var(--pub-accent-text)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>
      </Link>
    </SpotlightCard>
  );
}
