'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DataService } from '@/services/data-service';
import { StatsOverview } from '@/types/content';
import { formatDate } from '@/lib/utils/formatting';
import {
  FolderKanban,
  FileCode,
  Award,
  Briefcase,
  Wrench,
  Eye,
  Send,
  Plus,
  Clock,
  ArrowUpRight,
  Images,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/ToastContext';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const { success, error } = useToast();

  const loadStats = () => {
    setStats(DataService.getStatsOverview());
  };

  useEffect(() => {
    let active = true;
    DataService.syncWithServer()
      .catch(() => {})
      .finally(() => {
        if (active) loadStats();
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePublish = () => {
    setIsPublishing(true);
    const res = DataService.publishChanges();
    setIsPublishing(false);
    if (res.success) {
      fetch('/api/admin/supabase', { method: 'POST' }).catch(() => {});
      success(`Perubahan dipublikasikan! Versi v${res.versionNumber} aktif.`);
      loadStats();
    } else {
      error(res.error || 'Gagal mempublikasikan');
    }
  };

  if (!stats) return null;

  const statCards = [
    {
      label: 'Proyek Dipublikasikan',
      value: stats.publishedProjects,
      icon: <FolderKanban className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />,
      badge: 'Aktif di Web',
      badgeColor: 'bg-[#DCFCE7] text-[#166534] dark:bg-[#142B1E] dark:text-[#4ADE80]',
      href: '/admin/projects',
    },
    {
      label: 'Proyek Draft',
      value: stats.draftProjects,
      icon: <FileCode className="w-5 h-5 text-[#854D0E] dark:text-[#FACC15]" />,
      badge: stats.draftProjects > 0 ? 'Perlu Publish' : 'Sinkron',
      badgeColor:
        stats.draftProjects > 0
          ? 'bg-[#FEF3C7] text-[#854D0E] dark:bg-[#362A12] dark:text-[#FACC15]'
          : 'bg-[#EAE5D9] text-[#5B5954] dark:bg-[#1C1C26] dark:text-[#B7B7C2]',
      href: '/admin/projects',
    },
    {
      label: 'Sertifikat & Pencapaian',
      value: stats.activeAchievements,
      icon: <Award className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />,
      badge: 'Kredensial',
      badgeColor: 'bg-[#DCFCE7] text-[#166534] dark:bg-[#142B1E] dark:text-[#4ADE80]',
      href: '/admin/achievements',
    },
    {
      label: 'Pengalaman & Organisasi',
      value: stats.experiencesCount,
      icon: <Briefcase className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />,
      badge: 'Timeline',
      badgeColor: 'bg-[#2B5400]/10 text-[#2B5400] dark:bg-[#C8FF3D]/12 dark:text-[#C8FF3D]',
      href: '/admin/experiences',
    },
    {
      label: 'Keahlian & Teknologi',
      value: stats.skillsCount,
      icon: <Wrench className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />,
      badge: 'Kompetensi',
      badgeColor: 'bg-[#2B5400]/10 text-[#2B5400] dark:bg-[#C8FF3D]/12 dark:text-[#C8FF3D]',
      href: '/admin/skills',
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2B5400]/10 text-[#2B5400] dark:bg-[#C8FF3D]/12 dark:text-[#C8FF3D] font-mono-tech text-[11px] font-bold uppercase tracking-wider">
            <span>Ink &amp; Signal • Portfolio CMS</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-[#F2F2EE]">
            Selamat Datang, Administrator
          </h2>
          <div className="flex items-center gap-2 font-mono-tech text-xs text-[#5B5954] dark:text-[#8C8C99]">
            <Clock className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
            <span>Terakhir dipublikasikan: {formatDate(stats.lastPublishedAt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
          <Link
            href="/preview"
            target="_blank"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#3F3E3B] hover:text-[#121212] border border-[#DCD6C8] hover:bg-[#EAE5D9]/60 dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE] dark:border-[#2B2B38] dark:hover:bg-[#1C1C26] transition-all"
          >
            <Eye className="w-4 h-4" />
            <span>Pratinjau Draft</span>
          </Link>

          <Button
            variant="admin-primary"
            onClick={handlePublish}
            isLoading={isPublishing}
            leftIcon={<Send className="w-4 h-4" />}
            className="flex-1 sm:flex-none font-display font-bold"
          >
            Publikasikan Perubahan
          </Button>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statCards.map((card, i) => (
          <Link
            key={i}
            href={card.href}
            className="p-5 rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] shadow-xs hover:shadow-md transition-all hover:-translate-y-1 flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#1C1C26]">
                {card.icon}
              </div>
              <span className={`font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded-full ${card.badgeColor}`}>
                {card.badge}
              </span>
            </div>

            <div>
              <span className="font-display text-3xl font-extrabold text-[#121212] dark:text-[#F2F2EE]">
                {card.value}
              </span>
              <p className="text-xs font-medium text-[#5B5954] dark:text-[#8C8C99] mt-1">
                {card.label}
              </p>
            </div>

            <div className="pt-3 mt-3 border-t border-[#DCD6C8] dark:border-[#252532] flex items-center justify-between font-mono-tech text-[11px] text-[#2B5400] dark:text-[#C8FF3D] font-bold">
              <span>Kelola</span>
              <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions & Recent Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Quick Actions Panel */}
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 shadow-xs space-y-4">
          <h3 className="font-display font-bold text-base text-[#121212] dark:text-[#F2F2EE]">
            Aksi Cepat
          </h3>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            Jalan pintas untuk memperbarui konten, 3 foto cover, dan fun facts
          </p>

          <div className="space-y-2 pt-2">
            <Link
              href="/admin/projects?action=new"
              className="flex items-center justify-between p-3.5 rounded-xl border border-[#DCD6C8] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] bg-[#F4F1EA] dark:bg-[#0B0B0F] dark:border-[#252532] transition-colors group"
            >
              <div className="flex items-center gap-3">
                <Plus className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
                <span className="text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
                  Tambah Proyek Baru
                </span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#5B5954] group-hover:text-[#2B5400] dark:group-hover:text-[#C8FF3D]" />
            </Link>

            <Link
              href="/admin/profile#cover-photos"
              className="flex items-center justify-between p-3.5 rounded-xl border border-[#DCD6C8] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] bg-[#F4F1EA] dark:bg-[#0B0B0F] dark:border-[#252532] transition-colors group"
            >
              <div className="flex items-center gap-3">
                <Images className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
                <span className="text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
                  Atur 3 Foto Cover Depan
                </span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#5B5954] group-hover:text-[#2B5400] dark:group-hover:text-[#C8FF3D]" />
            </Link>

            <Link
              href="/admin/about#fun-facts"
              className="flex items-center justify-between p-3.5 rounded-xl border border-[#DCD6C8] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] bg-[#F4F1EA] dark:bg-[#0B0B0F] dark:border-[#252532] transition-colors group"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
                <span className="text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
                  Edit Fun Facts About Me
                </span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#5B5954] group-hover:text-[#2B5400] dark:group-hover:text-[#C8FF3D]" />
            </Link>

            <Link
              href="/admin/skills?action=new"
              className="flex items-center justify-between p-3.5 rounded-xl border border-[#DCD6C8] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] bg-[#F4F1EA] dark:bg-[#0B0B0F] dark:border-[#252532] transition-colors group"
            >
              <div className="flex items-center gap-3">
                <Plus className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
                <span className="text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
                  Tambah Keahlian / Skill
                </span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#5B5954] group-hover:text-[#2B5400] dark:group-hover:text-[#C8FF3D]" />
            </Link>
          </div>
        </div>

        {/* Activity Logs Panel */}
        <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-bold text-base text-[#121212] dark:text-[#F2F2EE]">
                  Aktivitas Administrasi Terbaru
                </h3>
                <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
                  Log riwayat perubahan konten dan publikasi
                </p>
              </div>
              <Link
                href="/admin/activity-logs"
                className="font-mono-tech text-xs font-bold text-[#2B5400] hover:underline dark:text-[#C8FF3D]"
              >
                Lihat Semua
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCD6C8] dark:border-[#252532] text-[#5B5954] dark:text-[#8C8C99]">
                    <th className="pb-3 font-semibold">Tindakan</th>
                    <th className="pb-3 font-semibold">Objek</th>
                    <th className="pb-3 font-semibold">Aktor</th>
                    <th className="pb-3 font-semibold text-right">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCD6C8] dark:divide-[#252532]">
                  {stats.recentLogs.slice(0, 5).map((log) => (
                    <tr key={log.id} className="hover:bg-[#F4F1EA]/60 dark:hover:bg-[#1C1C26]/50 transition-colors">
                      <td className="py-3 font-semibold text-[#121212] dark:text-[#F2F2EE]">
                        {log.action}
                      </td>
                      <td className="py-3 text-[#5B5954] dark:text-[#B7B7C2]">
                        {log.entity_type} {log.entity_id ? `(${log.entity_id})` : ''}
                      </td>
                      <td className="py-3 text-[#5B5954] dark:text-[#B7B7C2]">
                        {log.actor_id || 'admin'}
                      </td>
                      <td className="py-3 text-right font-mono-tech text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
                        {formatDate(log.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
