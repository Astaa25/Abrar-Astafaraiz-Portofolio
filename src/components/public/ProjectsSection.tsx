'use client';

import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Project } from '@/types/database';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import {
  StickyHorizontalRail,
  HorizontalRailCard,
} from '@/components/ui/StickyHorizontalRail';

interface ProjectsSectionProps {
  projects: Project[];
  title?: string;
  subtitle?: string;
}

export function ProjectsSection({
  projects,
  title = 'Selected Projects',
  subtitle = 'Case Studies & Builds',
}: ProjectsSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  const visibleProjects = useMemo(
    () => (projects || []).filter((p) => p.is_visible !== false),
    [projects]
  );

  const orderedProjects = useMemo(() => {
    if (visibleProjects.length === 0) return [];
    const featuredIdx = visibleProjects.findIndex((p) => p.is_featured);
    const chosenIdx = featuredIdx !== -1 ? featuredIdx : 0;
    const featured = visibleProjects[chosenIdx];
    const rest = visibleProjects.filter((_, idx) => idx !== chosenIdx);
    return [featured, ...rest];
  }, [visibleProjects]);

  const header = (
    <div className="mb-4 sm:mb-5 space-y-1">
      <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
        03 // {subtitle}
      </span>
      <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pub-text)]">
        {title}
      </h2>
    </div>
  );

  const ambientBackground = (
    <motion.div
      aria-hidden="true"
      animate={
        prefersReducedMotion
          ? undefined
          : { x: [-20, 25, -20], opacity: [0.35, 0.55, 0.35] }
      }
      transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      className="pointer-events-none absolute -top-24 left-1/3 w-[520px] h-[360px] rounded-full blur-[120px]"
      style={{
        background: 'radial-gradient(circle, var(--pub-accent-soft) 0%, transparent 72%)',
      }}
    />
  );

  if (orderedProjects.length === 0) {
    return (
      <section
        id="projects"
        className="py-16 sm:py-20 bg-[var(--sec-projects-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {header}
          <SpotlightCard className="p-12 text-center">
            <p className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
              No published projects yet.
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
      bgClassName="bg-[var(--sec-projects-bg)]"
      ambientBackground={ambientBackground}
      measureKey={orderedProjects.length}
    >
      {orderedProjects.map((project, idx) => (
        <HorizontalRailCard
          key={project.id}
          className={
            idx === 0
              ? 'snap-start shrink-0 w-[84vw] max-w-[345px] sm:max-w-none sm:w-[540px] lg:w-[660px]'
              : 'snap-start shrink-0 w-[80vw] max-w-[310px] sm:max-w-none sm:w-[330px] lg:w-[355px]'
          }
        >
          <ProjectCard
            project={project}
            index={idx}
            variant={idx === 0 ? 'featured' : 'standard'}
          />
        </HorizontalRailCard>
      ))}
    </StickyHorizontalRail>
  );
}
