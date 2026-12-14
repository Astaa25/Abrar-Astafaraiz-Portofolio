import React from 'react';
import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ServerDataService } from '@/services/server-data-service';
import { createAdminClient } from '@/lib/supabase/admin';
import { Project, ProjectImage } from '@/types/database';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ImageCarousel } from '@/components/projects/ImageCarousel';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Layers,
  Target,
  Wrench,
} from 'lucide-react';

export const instant = false;

interface CaseStudyPageProps {
  params: Promise<{ slug: string }>;
}

function deriveCaseStudyBlocks(project: Project) {
  const paragraphs = (project.full_description || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Split long single paragraph into sentences gracefully if author wrote one continuous block
  const sentences =
    paragraphs.length === 1
      ? paragraphs[0]
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  let problemText = project.short_description;
  let solutionText = project.full_description;
  let outcomeText = `Berhasil diimplementasikan dalam kategori ${project.category} pada tahun ${project.year} menggunakan ${project.technologies.slice(0, 4).join(', ')} dengan fokus pada keandalan, struktur kode bersih, dan kemudahan penggunaan.`;

  if (paragraphs.length >= 3) {
    problemText = paragraphs[0];
    solutionText = paragraphs.slice(1, -1).join('\n\n');
    outcomeText = paragraphs[paragraphs.length - 1];
  } else if (paragraphs.length === 2) {
    problemText = paragraphs[0];
    solutionText = paragraphs[1];
  } else if (sentences.length >= 3) {
    problemText = sentences[0];
    solutionText = sentences.slice(1, -1).join(' ');
    outcomeText = sentences[sentences.length - 1];
  }

  return { problemText, solutionText, outcomeText };
}

export async function generateMetadata({ params }: CaseStudyPageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const content = await ServerDataService.getPublishedContent();
  const project = content.projects.find((p) => p.slug === slug && p.is_visible !== false);

  if (!project) {
    return {
      title: 'Proyek Tidak Ditemukan',
    };
  }

  const siteTitle = content.settings?.seo?.site_title || 'Abrar Astafaraiz';

  return {
    title: `${project.title} — Studi Kasus | ${siteTitle}`,
    description: project.short_description,
    openGraph: {
      title: `${project.title} — Studi Kasus`,
      description: project.short_description,
      images: project.cover_image_path ? [{ url: project.cover_image_path }] : undefined,
      type: 'article',
    },
  };
}

export default async function ProjectCaseStudyPage({ params }: CaseStudyPageProps) {
  await connection();
  const { slug } = await params;
  const content = await ServerDataService.getPublishedContent();

  const visibleProjects = content.projects.filter((p) => p.is_visible !== false);
  const currentIdx = visibleProjects.findIndex((p) => p.slug === slug);

  if (currentIdx === -1) {
    notFound();
  }

  const project = visibleProjects[currentIdx];
  const prevProject = currentIdx > 0 ? visibleProjects[currentIdx - 1] : null;
  const nextProject =
    currentIdx < visibleProjects.length - 1 ? visibleProjects[currentIdx + 1] : null;

  const { problemText, solutionText, outcomeText } = deriveCaseStudyBlocks(project);

  // Resolve gallery images from CMS project -> Supabase project_images -> local snapshot fallback
  let resolvedImages: ProjectImage[] = project.images ? [...project.images] : [];

  if (resolvedImages.length === 0) {
    try {
      const supabase = createAdminClient();
      if (supabase) {
        const { data: dbImages } = await supabase
          .from('project_images')
          .select('*')
          .eq('project_id', project.id)
          .order('sort_order', { ascending: true });
        if (dbImages && dbImages.length > 0) {
          resolvedImages = dbImages as ProjectImage[];
        }
      }
    } catch {}
  }

  if (resolvedImages.length === 0) {
    try {
      const filePath = path.join(process.cwd(), 'data', 'published-content.json');
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        const localMatch = (parsed?.published?.projects || []).find(
          (p: Project) => p.slug === project.slug
        );
        if (localMatch?.images && localMatch.images.length > 0) {
          resolvedImages = localMatch.images as ProjectImage[];
        }
      }
    } catch {}
  }

  // Build gallery array ensuring cover image is always included alongside CMS gallery images
  const galleryImages: ProjectImage[] = [];
  if (resolvedImages.length > 0) {
    const hasCover = resolvedImages.some((img) => img.storage_path === project.cover_image_path);
    if (!hasCover && project.cover_image_path) {
      galleryImages.push({
        id: `${project.id}-cover`,
        project_id: project.id,
        storage_path: project.cover_image_path,
        alt_text: project.title,
        caption: `Tampilan utama — ${project.title}`,
        sort_order: 0,
        created_at: project.created_at,
      });
    }
    galleryImages.push(...resolvedImages);
  } else if (project.cover_image_path) {
    galleryImages.push({
      id: `${project.id}-cover`,
      project_id: project.id,
      storage_path: project.cover_image_path,
      alt_text: project.title,
      caption: `Tampilan utama — ${project.title}`,
      sort_order: 0,
      created_at: project.created_at,
    });
  }

  const showProjectUrl =
    project.project_url_enabled && project.project_url && project.project_url.trim().length > 0;

  return (
    <div className="min-h-screen bg-[var(--pub-bg)] text-[var(--pub-text)] transition-colors selection:bg-[#C8FF3D] selection:text-[#0B0B0F] flex flex-col">
      <Navbar
        sections={content.sections}
        projects={visibleProjects}
        displayName={content.profile.display_name}
        siteLogoUrl={content.settings?.appearance?.site_logo_url}
        siteLogoInitials={content.settings?.appearance?.site_logo_initials}
        siteLogoShape={content.settings?.appearance?.site_logo_shape}
      />

      <main className="flex-1 pt-24 pb-20 sm:pt-28 sm:pb-24">
        <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
          {/* Top Breadcrumb */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/#projects"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] font-mono-tech text-xs text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" />
              <span>Kembali ke Proyek</span>
            </Link>

            <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[var(--pub-text-muted)]">
              CASE STUDY #{String(currentIdx + 1).padStart(2, '0')} /{' '}
              {String(visibleProjects.length).padStart(2, '0')}
            </span>
          </div>

          {/* Editorial Title Block */}
          <header className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
              <span className="px-3 py-1 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25 text-[var(--pub-accent-text)] font-bold uppercase">
                {project.category}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-text-secondary)]">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {project.year}
              </span>
              {project.is_featured && (
                <span className="px-3 py-1 rounded-full bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] font-bold uppercase">
                  Featured
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-[var(--pub-text)]">
              {project.title}
            </h1>

            <p className="text-base sm:text-lg text-[var(--pub-text-secondary)] leading-relaxed max-w-3xl">
              {project.short_description}
            </p>
          </header>

          {/* Gallery Showcase */}
          <section aria-label="Galeri proyek">
            <ImageCarousel images={galleryImages} title={project.title} />
          </section>

          {/* Structured Case Study Bento: Masalah, Solusi, Hasil */}
          <section aria-label="Detail studi kasus" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 1. Masalah & Konteks */}
            <SpotlightCard className="lg:col-span-6 p-6 sm:p-7 space-y-3">
              <div className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                <Target className="w-4 h-4" aria-hidden="true" />
                <span>01 // Masalah &amp; Konteks</span>
              </div>
              <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed whitespace-pre-line">
                {problemText}
              </p>
            </SpotlightCard>

            {/* 2. Solusi & Implementasi */}
            <SpotlightCard className="lg:col-span-6 p-6 sm:p-7 space-y-3">
              <div className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                <Wrench className="w-4 h-4" aria-hidden="true" />
                <span>02 // Pendekatan &amp; Solusi</span>
              </div>
              <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed whitespace-pre-line">
                {solutionText}
              </p>
            </SpotlightCard>

            {/* 3. Tech Stack */}
            <SpotlightCard className="lg:col-span-5 p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                  <Cpu className="w-4 h-4" aria-hidden="true" />
                  <span>03 // Tech Stack</span>
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--pub-text-muted)]">
                  {project.technologies.length} tools
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {project.technologies.map((tech, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] font-mono-tech text-xs font-semibold text-[var(--pub-text)]"
                  >
                    <Layers className="w-3 h-3 text-[var(--pub-accent-text)]" aria-hidden="true" />
                    {tech}
                  </span>
                ))}
              </div>
            </SpotlightCard>

            {/* 4. Hasil & Dampak */}
            <SpotlightCard className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>04 // Hasil &amp; Ringkasan</span>
                </div>
                <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed whitespace-pre-line">
                  {outcomeText}
                </p>
              </div>

              {/* Optional external link matching CMS toggle */}
              {showProjectUrl && (
                <div className="pt-4 border-t border-[var(--pub-border)]">
                  <a
                    href={project.project_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--pub-accent)] hover:bg-[var(--pub-accent-hover)] text-[var(--pub-accent-ink)] font-display font-bold text-sm transition-colors"
                  >
                    <span>Website project ini</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </SpotlightCard>
          </section>

          {/* Next / Previous Case Study Navigation */}
          {(prevProject || nextProject) && (
            <nav
              aria-label="Navigasi antar studi kasus"
              className="pt-8 border-t border-[var(--pub-border)] grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {prevProject ? (
                <Link
                  href={`/projects/${prevProject.slug}`}
                  className="group p-5 rounded-2xl bg-[var(--pub-surface)] border border-[var(--pub-border)] hover:border-[var(--pub-accent-text)] transition-colors flex flex-col gap-1.5"
                >
                  <span className="font-mono-tech text-[11px] text-[var(--pub-text-muted)] inline-flex items-center gap-1.5">
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Studi Kasus Sebelumnya
                  </span>
                  <span className="font-display font-bold text-base text-[var(--pub-text)] group-hover:text-[var(--pub-accent-text)] transition-colors">
                    {prevProject.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}

              {nextProject ? (
                <Link
                  href={`/projects/${nextProject.slug}`}
                  className="group p-5 rounded-2xl bg-[var(--pub-surface)] border border-[var(--pub-border)] hover:border-[var(--pub-accent-text)] transition-colors flex flex-col sm:items-end text-left sm:text-right gap-1.5"
                >
                  <span className="font-mono-tech text-[11px] text-[var(--pub-text-muted)] inline-flex items-center gap-1.5">
                    Studi Kasus Berikutnya
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-display font-bold text-base text-[var(--pub-text)] group-hover:text-[var(--pub-accent-text)] transition-colors inline-flex items-center gap-1.5">
                    <span>{nextProject.title}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </span>
                </Link>
              ) : (
                <div />
              )}
            </nav>
          )}
        </article>
      </main>

      <Footer
        socialLinks={content.socialLinks}
        footerText={content.settings.contact_info.footer_text}
        displayName={content.profile.display_name}
        siteLogoUrl={content.settings?.appearance?.site_logo_url}
        siteLogoInitials={content.settings?.appearance?.site_logo_initials}
        siteLogoShape={content.settings?.appearance?.site_logo_shape}
      />
    </div>
  );
}

