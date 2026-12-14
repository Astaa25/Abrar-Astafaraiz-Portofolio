'use client';

import React, { useMemo } from 'react';
import { Project } from '@/types/database';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { FolderGit2 } from 'lucide-react';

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
  // Show ALL visible projects from CMS (no truncation)
  const visibleProjects = useMemo(
    () => (projects || []).filter((p) => p.is_visible !== false),
    [projects]
  );

  // Pick 1 primary featured project + render all remaining projects below
  const { featuredProject, remainingProjects } = useMemo(() => {
    if (visibleProjects.length === 0) {
      return { featuredProject: null, remainingProjects: [] as Project[] };
    }
    const featuredIdx = visibleProjects.findIndex((p) => p.is_featured);
    const chosenIdx = featuredIdx !== -1 ? featuredIdx : 0;
    const featured = visibleProjects[chosenIdx];
    const rest = visibleProjects.filter((_, idx) => idx !== chosenIdx);
    return { featuredProject: featured, remainingProjects: rest };
  }, [visibleProjects]);

  return (
    <section
      id="projects"
      className="py-20 sm:py-24 bg-[var(--pub-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-12">
          <div className="space-y-2">
            <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
              03 // {subtitle}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
              {title}
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--pub-surface)] border border-[var(--pub-border)] font-mono-tech text-xs text-[var(--pub-text-secondary)] self-start md:self-auto">
            <FolderGit2 className="w-4 h-4 text-[var(--pub-accent-text)]" aria-hidden="true" />
            <span>
              Menampilkan semua{' '}
              <strong className="text-[var(--pub-text)]">{visibleProjects.length}</strong> proyek
            </span>
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <SpotlightCard className="p-12 text-center">
            <p className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
              Belum ada proyek yang dipublikasikan di CMS.
            </p>
          </SpotlightCard>
        ) : (
          <div className="space-y-6">
            {/* 1. Primary Featured Editorial Showcase */}
            {featuredProject && (
              <ProjectCard project={featuredProject} index={0} variant="featured" />
            )}

            {/* 2. All Remaining Projects in Editorial Asymmetric/Compact Grid */}
            {remainingProjects.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {remainingProjects.map((project, idx) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    index={idx + 1}
                    variant="standard"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
