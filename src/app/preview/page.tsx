'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/auth-context';
import { useToast } from '@/components/feedback/ToastContext';
import { DataService } from '@/services/data-service';
import { WebsiteContent } from '@/types/content';
import { Navbar } from '@/components/layout/Navbar';
import { HeroSection } from '@/components/public/HeroSection';
import { AboutSection } from '@/components/public/AboutSection';
import { SkillsSection } from '@/components/public/SkillsSection';
import { ProjectsSection } from '@/components/public/ProjectsSection';
import { AchievementsSection } from '@/components/public/AchievementsSection';
import { ExperienceSection } from '@/components/public/ExperienceSection';
import { ContactSection } from '@/components/public/ContactSection';
import { Footer } from '@/components/layout/Footer';
import { Eye, Send, ArrowLeft, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function PreviewPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const { success, error } = useToast();

  const [content, setContent] = useState<WebsiteContent | null>(() =>
    typeof window !== 'undefined' ? DataService.getDraftContent() : null
  );
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/adalah/login?redirect=/preview');
    }
  }, [isAuthenticated, authLoading, router]);

  const handlePublish = () => {
    setIsPublishing(true);
    const res = DataService.publishChanges();
    if (res.success) {
      success(`Berhasil dipublikasikan! Versi v${res.versionNumber} kini aktif di website publik.`);
      setTimeout(() => {
        router.push('/');
      }, 1200);
    } else {
      error(res.error || 'Gagal mempublikasikan draft.');
      setIsPublishing(false);
    }
  };

  const handleDiscard = () => {
    if (confirm('Apakah Anda yakin ingin membuang semua perubahan draft dan mengembalikan ke versi publik aktif?')) {
      DataService.discardDraftChanges();
      setContent(DataService.getDraftContent());
      success('Perubahan draft telah dibatalkan.');
    }
  };

  if (authLoading || !content) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F1EA] dark:bg-[#0B0B0F]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#2B5400] dark:border-[#C8FF3D] border-t-transparent rounded-full animate-spin" />
          <p className="font-mono-tech text-xs font-semibold text-[#5B5954] dark:text-[#8C8C99]">
            Loading draft preview...
          </p>
        </div>
      </div>
    );
  }

  const getSectionMeta = (key: string) => {
    return content.sections.find((s) => s.section_key === key);
  };

  return (
    <div className="min-h-screen bg-[var(--pub-bg)] text-[var(--pub-text)] transition-colors relative selection:bg-[#C8FF3D] selection:text-[#0B0B0F]">
      {/* Top Floating Preview Control Bar */}
      <div className="sticky top-0 inset-x-0 z-50 bg-[#0B0B0F] text-[#F2F2EE] border-b border-[#C8FF3D]/30 px-4 py-2.5 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-semibold">
          <Eye className="w-4 h-4 animate-pulse text-[#C8FF3D]" />
          <span>Mode Pratinjau Draft — Menampilkan data draft yang belum dipublikasikan</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F2F2EE] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Admin</span>
          </Link>

          <button
            type="button"
            onClick={handleDiscard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#C43D4B] text-[#F2F2EE] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Buang Draft</span>
          </button>

          <Button
            size="sm"
            onClick={handlePublish}
            isLoading={isPublishing}
            className="bg-[#C8FF3D] text-[#0B0B0F] hover:bg-[#D6FF6B] font-display font-bold px-3.5 py-1.5 text-xs shadow-sm cursor-pointer"
            leftIcon={<Send className="w-3.5 h-3.5" />}
          >
            Publikasikan Sekarang
          </Button>
        </div>
      </div>

      {/* Main Content with Draft Values */}
      <Navbar
        sections={content.sections}
        projects={content.projects}
        displayName={content.profile.display_name}
        siteLogoUrl={content.settings?.appearance?.site_logo_url}
        siteLogoInitials={content.settings?.appearance?.site_logo_initials}
        siteLogoShape={content.settings?.appearance?.site_logo_shape}
      />

      <main>
        {getSectionMeta('hero')?.is_visible !== false && (
          <HeroSection
            profile={content.profile}
            projects={content.projects}
            coverPhotos={content.settings?.appearance?.cover_photos}
          />
        )}

        {getSectionMeta('about')?.is_visible !== false && (
          <AboutSection
            profile={content.profile}
            title={getSectionMeta('about')?.title}
            subtitle={getSectionMeta('about')?.subtitle}
            highlights={content.settings?.about_highlights}
            funFacts={content.settings?.appearance?.fun_facts}
            cmsStats={{
              projectsCount: content.projects.filter((p) => p.is_visible !== false).length,
              skillsCount: content.skills.filter((s) => s.is_visible !== false).length,
              achievementsCount: content.achievements.filter((a) => a.is_visible !== false).length,
              experiencesCount: content.experiences.filter((e) => e.is_visible !== false).length,
              lastUpdated: content.lastUpdated || content.profile.updated_at,
            }}
          />
        )}

        {getSectionMeta('skills')?.is_visible !== false && (
          <SkillsSection
            skills={content.skills}
            title={getSectionMeta('skills')?.title}
            subtitle={getSectionMeta('skills')?.subtitle}
          />
        )}

        {getSectionMeta('projects')?.is_visible !== false && (
          <ProjectsSection
            projects={content.projects}
            title={getSectionMeta('projects')?.title}
            subtitle={getSectionMeta('projects')?.subtitle}
          />
        )}

        {getSectionMeta('achievements')?.is_visible !== false && (
          <AchievementsSection
            achievements={content.achievements}
            title={getSectionMeta('achievements')?.title}
            subtitle={getSectionMeta('achievements')?.subtitle}
          />
        )}

        {getSectionMeta('experience')?.is_visible !== false && (
          <ExperienceSection
            experiences={content.experiences}
            title={getSectionMeta('experience')?.title}
            subtitle={getSectionMeta('experience')?.subtitle}
          />
        )}

        {getSectionMeta('contact')?.is_visible !== false && (
          <ContactSection
            socialLinks={content.socialLinks}
            contactInfo={content.settings.contact_info}
            title={getSectionMeta('contact')?.title}
            subtitle={getSectionMeta('contact')?.subtitle}
          />
        )}
      </main>

      <Footer
        socialLinks={content.socialLinks}
        footerText={content.settings.contact_info.footer_text}
        displayName={content.profile.display_name}
      />
    </div>
  );
}
