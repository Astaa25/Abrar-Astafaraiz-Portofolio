'use client';

import React, { useMemo } from 'react';
import { Project } from '@/types/database';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { StickyHorizontalRail } from '@/components/ui/StickyHorizontalRail';

interface ProjectsSectionProps {
  projects: Project[];
  title?: string;
  subtitle?: string;
}

export function ProjectsSection({
  projects,
  title = 'Proyek Pilihan',
  subtitle = 'Editorial Case Studies',
}: ProjectsSectionProps) {
  const visibleProjects = useMemo(
    () => (projects || []).filter((p) => p.is_visible !== false),
    [projects]
  );

  // Order with 1 featured showcase first, followed by ALL remaining projects
  const orderedProjects = useMemo(() => {
    if (visibleProjects.length === 0) return [];
    const featuredIdx = visibleProjects.findIndex((p) => p.is_featured);
    const chosenIdx = featuredIdx !== -1 ? featuredIdx : 0;
    const featured = visibleProjects[chosenIdx];
    const rest = visibleProjects.filter((_, idx) => idx !== chosenIdx);
    return [featured, ...rest];
  }, [visibleProjects]);

  const header = (
    <div className="mb-6 sm:mb-8">
      <div className="space-y-1.5">
        <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
          03 // {subtitle}
        </span>
        <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
          {title}
        </h2>
      </div>
    </div>
  );

  if (orderedProjects.length === 0) {
    return (
      <section
        id="projects"
        className="py-20 sm:py-24 bg-[var(--pub-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {header}
          <SpotlightCard className="p-12 text-center">
            <p className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
              Belum ada proyek yang dipublikasikan.
            </p>
          </SpotlightCard>
        </div>
      </section>
    );
  }

  return (
    <StickyHorizontalRail
      id="projects"
      header={header}
      measureKey={orderedProjects.length}
    >
      {orderedProjects.map((project, idx) => (
        <div
          key={project.id}
          className={
            idx === 0
              ? 'snap-start shrink-0 w-[86vw] sm:w-[580px] lg:w-[700px]'
              : 'snap-start shrink-0 w-[82vw] sm:w-[350px] lg:w-[390px]'
          }
        >
          <ProjectCard
            project={project}
            index={idx}
            variant={idx === 0 ? 'featured' : 'standard'}
          />
        </div>
      ))}
    </StickyHorizontalRail>
  );
}
