'use client';

import React from 'react';
import { Profile, AboutHighlight } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { formatDate } from '@/lib/utils/formatting';
import {
  GraduationCap,
  Terminal,
  Database,
  Sparkles,
  CheckCircle2,
  Cpu,
  Network,
  Layout,
  Server,
  Code2,
  Wrench,
  BookOpen,
  Radio,
  FolderKanban,
  Layers,
  Award,
  Briefcase,
  Clock,
} from 'lucide-react';

interface LiveCmsStats {
  projectsCount: number;
  skillsCount: number;
  achievementsCount: number;
  experiencesCount: number;
  lastUpdated?: string;
}

interface AboutSectionProps {
  profile: Profile;
  title?: string;
  subtitle?: string;
  highlights?: AboutHighlight[];
  cmsStats?: LiveCmsStats;
}

export function AboutSection({
  profile,
  title = 'Tentang Saya',
  subtitle = 'Latar Belakang & Profil Singkat',
  highlights,
  cmsStats,
}: AboutSectionProps) {
  const getHighlightIcon = (iconName?: string) => {
    const cls = 'w-4 h-4 text-[var(--pub-accent-text)]';
    switch (iconName?.toLowerCase()) {
      case 'graduationcap':
        return <GraduationCap className={cls} />;
      case 'terminal':
        return <Terminal className={cls} />;
      case 'database':
        return <Database className={cls} />;
      case 'sparkles':
        return <Sparkles className={cls} />;
      case 'cpu':
        return <Cpu className={cls} />;
      case 'network':
        return <Network className={cls} />;
      case 'layout':
        return <Layout className={cls} />;
      case 'server':
        return <Server className={cls} />;
      case 'code2':
        return <Code2 className={cls} />;
      case 'bookopen':
        return <BookOpen className={cls} />;
      default:
        return <Wrench className={cls} />;
    }
  };

  const activeHighlights =
    highlights && highlights.length > 0
      ? highlights
      : [
          {
            id: 'ah-1',
            icon_name: 'GraduationCap',
            title: 'Pendidikan Akademik',
            description:
              'Mahasiswa Teknik Informatika dengan pemahaman teori komputasi, algoritma, dan rekayasa perangkat lunak.',
          },
          {
            id: 'ah-2',
            icon_name: 'Terminal',
            title: 'Software & Web Engineering',
            description:
              'Berpengalaman membangun aplikasi full-stack modern dengan TypeScript, React, Next.js, dan RESTful API.',
          },
          {
            id: 'ah-3',
            icon_name: 'Database',
            title: 'Manajemen Data & Keamanan',
            description:
              'Perancangan skema relasional, optimasi query PostgreSQL/MySQL, serta integrasi Supabase Auth & RLS.',
          },
          {
            id: 'ah-4',
            icon_name: 'Sparkles',
            title: 'Desain & Pengalaman Pengguna',
            description:
              'Mengutamakan kejelasan hierarki visual, aksesibilitas, responsivitas, dan interaksi yang halus.',
          },
        ];

  const principles = [
    'Clean Code & Modular Architecture',
    'Responsive & Mobile-First Craft',
    'Relational Database Normalization',
    'Security & Performance Oriented',
  ];

  return (
    <section
      id="about"
      className="py-20 sm:py-24 bg-[var(--pub-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-12">
          <div className="space-y-2">
            <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
              01 // {subtitle}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
              {title}
            </h2>
          </div>
          <p className="font-mono-tech text-xs text-[var(--pub-text-muted)] max-w-sm">
            Bento overview — profil rekayasa, prinsip kerja, dan telemetri konten langsung dari CMS.
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Box 1: Editorial Bio & Principles (8 cols) */}
          <SpotlightCard className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] font-mono-tech text-[11px] uppercase tracking-wider text-[var(--pub-text-secondary)]">
                <span>README.md</span>
                <span className="text-[var(--pub-accent-text)]">•</span>
                <span>{profile.display_name}</span>
              </div>

              <p className="font-display text-xl sm:text-2xl font-bold leading-snug text-[var(--pub-text)]">
                {profile.about_content}
              </p>

              <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed">
                Dalam setiap sistem yang saya bangun, fokus utama bukan sekadar berjalan di layar,
                melainkan struktur kode yang terawat, arsitektur basis data yang rapi, serta interaksi
                antarmuka yang cepat dan aksesibel di berbagai perangkat.
              </p>
            </div>

            <div className="pt-5 border-t border-[var(--pub-border)] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {principles.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] text-xs font-medium text-[var(--pub-text)]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[var(--pub-accent-text)] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </SpotlightCard>

          {/* Box 2: Widget "Live from CMS" (4 cols) */}
          <SpotlightCard className="lg:col-span-4 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25">
                  <Radio className="w-3.5 h-3.5 text-[var(--pub-accent-text)] animate-pulse" aria-hidden="true" />
                  <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                    Live from CMS
                  </span>
                </div>
                <span className="font-mono-tech text-[10px] uppercase text-[var(--pub-text-muted)]">
                  SYNCED
                </span>
              </div>

              <p className="text-xs text-[var(--pub-text-secondary)] leading-relaxed">
                Seluruh konten publik di halaman ini dirender dinamis dari snapshot publikasi CMS.
              </p>
            </div>

            {/* Telemetry Counters */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                  <span className="font-mono-tech text-[10px] uppercase">Proyek</span>
                  <FolderKanban className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--pub-text)]">
                  {cmsStats?.projectsCount ?? 0}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                  <span className="font-mono-tech text-[10px] uppercase">Skills Aktif</span>
                  <Layers className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--pub-text)]">
                  {cmsStats?.skillsCount ?? 0}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                  <span className="font-mono-tech text-[10px] uppercase">Sertifikat</span>
                  <Award className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                </div>
                <p className="font-display text-2xl font-extrabold text-[var(--pub-text)]">
                  {cmsStats?.achievementsCount ?? 0}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                  <span className="font-mono-tech text-[10px] uppercase">Pengalaman</span>
                  <Briefcase className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                </div>
                <p className="font-display text-2xl font-extrabold text-[var(--pub-text)]">
                  {cmsStats?.experiencesCount ?? 0}
                </p>
              </div>
            </div>

            {/* Last Published Timestamp */}
            <div className="pt-3.5 border-t border-[var(--pub-border)] flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[var(--pub-text-muted)]">
                <Clock className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                Publikasi terakhir
              </span>
              <span className="font-mono-tech font-semibold text-[var(--pub-text)] text-right">
                {formatDate(cmsStats?.lastUpdated || profile.updated_at)}
              </span>
            </div>
          </SpotlightCard>

          {/* Boxes 3..N: Dynamic Highlight Bento Cards */}
          {activeHighlights.map((item, idx) => (
            <SpotlightCard
              key={item.id}
              className="lg:col-span-3 sm:col-span-6 p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/20 flex items-center justify-center">
                  {getHighlightIcon(item.icon_name)}
                </div>
                <span className="font-mono-tech text-[11px] font-semibold text-[var(--pub-text-muted)]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-base text-[var(--pub-text)]">
                  {item.title}
                </h3>
                <p className="text-xs text-[var(--pub-text-secondary)] leading-relaxed">
                  {item.description}
                </p>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
