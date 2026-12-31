'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/auth-context';
import { useTheme } from '@/lib/theme/theme-context';
import { useToast } from '@/components/feedback/ToastContext';
import { DataService } from '@/services/data-service';
import {
  LayoutDashboard,
  User,
  FileText,
  Wrench,
  FolderKanban,
  Award,
  Briefcase,
  Share2,
  SlidersHorizontal,
  Palette,
  Search,
  History,
  ShieldCheck,
  Wallet,
  LogOut,
  Eye,
  ExternalLink,
  Send,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SupabaseSyncModal } from '@/components/admin/SupabaseSyncModal';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { adminTheme, toggleAdminTheme } = useTheme();
  const { success, error } = useToast();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/adalah/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, router, pathname]);

  // Critical: Always hydrate local CMS cache from live Supabase on admin mount
  // so stale browser localStorage never overwrites live Supabase projects or logo.
  useEffect(() => {
    let active = true;
    if (!isLoading && isAuthenticated) {
      DataService.syncWithServer()
        .catch(() => {})
        .finally(() => {
          if (active) setIsSyncing(false);
        });
    }
    return () => {
      active = false;
    };
  }, [isLoading, isAuthenticated]);

  if (isLoading || !isAuthenticated || isSyncing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F1EA] dark:bg-[#0B0B0F] text-[#121212] dark:text-[#F2F2EE]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-2 border-[#2B5400] dark:border-[#C8FF3D] border-t-transparent rounded-full animate-spin" />
          <p className="font-mono-tech text-xs font-semibold text-[#5B5954] dark:text-[#8C8C99]">
            {isLoading || !isAuthenticated
              ? 'Verifying administrator session...'
              : 'Syncing live CMS database...'}
          </p>
        </div>
      </div>
    );
  }

  const navItems: NavItem[] = [
    { label: 'Overview', href: '/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Profile & Hero', href: '/admin/profile', icon: <User className="w-4 h-4" /> },
    { label: 'About & Fun Facts', href: '/admin/about', icon: <FileText className="w-4 h-4" /> },
    { label: 'Skills', href: '/admin/skills', icon: <Wrench className="w-4 h-4" /> },
    { label: 'Projects', href: '/admin/projects', icon: <FolderKanban className="w-4 h-4" /> },
    { label: 'Achievements', href: '/admin/achievements', icon: <Award className="w-4 h-4" /> },
    { label: 'Experience', href: '/admin/experiences', icon: <Briefcase className="w-4 h-4" /> },
    { label: 'Contact & Socials', href: '/admin/contact', icon: <Share2 className="w-4 h-4" /> },
    { label: 'Section Management', href: '/admin/sections', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { label: 'Website Appearance', href: '/admin/appearance', icon: <Palette className="w-4 h-4" /> },
    { label: 'SEO Settings', href: '/admin/seo', icon: <Search className="w-4 h-4" /> },
    { label: 'Activity Logs', href: '/admin/activity-logs', icon: <History className="w-4 h-4" /> },
    { label: 'Account & Security', href: '/admin/security', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Personal Finance', href: '/finance', icon: <Wallet className="w-4 h-4" /> },
  ];

  const handleQuickPublish = () => {
    if (confirm('Apakah Anda ingin mempublikasikan seluruh perubahan draft ke website publik sekarang?')) {
      setIsPublishing(true);
      const res = DataService.publishChanges();
      setIsPublishing(false);
      if (res.success) {
        fetch('/api/admin/supabase', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(DataService.getDraftContent()),
        }).catch(() => {});
        success(`Perubahan berhasil dipublikasikan! Versi publik aktif v${res.versionNumber}.`);
      } else {
        error(res.error || 'Gagal mempublikasikan perubahan.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] dark:bg-[#0B0B0F] text-[#121212] dark:text-[#F2F2EE] flex">
      {/* Desktop Sidebar (Ink & Signal Studio) */}
      <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 left-0 bg-white dark:bg-[#14141B] border-r border-[#DCD6C8] dark:border-[#252532] z-30">
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-[#DCD6C8] dark:border-[#252532]">
          <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F3F0E9] shrink-0">
            <Image
              src="/images/brand-logo-ink.svg"
              alt="Abrar Studio"
              fill
              sizes="36px"
              className="object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-sm text-[#121212] dark:text-[#F2F2EE] truncate">
              Portfolio Admin
            </h1>
            <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#2B5400] dark:text-[#C8FF3D] font-bold">
              Ink &amp; Signal CMS
            </p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3.5 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#C8FF3D] text-[#0B0B0F] shadow-xs font-bold'
                    : 'text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9]/70 dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE] dark:hover:bg-[#1C1C26]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User & Logout Footer */}
        <div className="p-4 border-t border-[#DCD6C8] dark:border-[#252532] space-y-2">
          <div className="px-3 py-1 flex flex-col text-xs">
            <span className="font-display font-bold text-[#121212] dark:text-[#F2F2EE] truncate">
              {user?.name || 'Abrar Astafaraiz'}
            </span>
            <span className="font-mono-tech text-[#5B5954] dark:text-[#8C8C99] truncate text-[10px]">
              {user?.email || 'astaabrar@gmail.com'}
            </span>
          </div>
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#3B1820] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative w-72 bg-white dark:bg-[#14141B] border-r border-[#DCD6C8] dark:border-[#252532] flex flex-col z-10 animate-in slide-in-from-left duration-200">
            <div className="h-16 flex items-center justify-between px-5 border-b border-[#DCD6C8] dark:border-[#252532]">
              <div className="flex items-center gap-2.5">
                <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F3F0E9]">
                  <Image
                    src="/images/brand-logo-ink.svg"
                    alt="Abrar Studio"
                    fill
                    sizes="32px"
                    className="object-contain"
                  />
                </div>
                <span className="font-display font-bold text-sm">Portfolio Admin</span>
              </div>
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg text-[#5B5954] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:bg-[#1C1C26]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3.5 space-y-1">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-[#C8FF3D] text-[#0B0B0F] font-bold'
                        : 'text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9]/70 dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE] dark:hover:bg-[#1C1C26]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#DCD6C8] dark:border-[#252532] space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/preview"
                  target="_blank"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#121212] dark:text-[#F2F2EE] border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F4F1EA] dark:bg-[#0B0B0F]"
                >
                  <Eye className="w-3.5 h-3.5 text-[#2B5400] dark:text-[#C8FF3D]" />
                  <span>Preview</span>
                </Link>
                <Link
                  href="/"
                  target="_blank"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#121212] dark:text-[#F2F2EE] border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F4F1EA] dark:bg-[#0B0B0F]"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#2B5400] dark:text-[#C8FF3D]" />
                  <span>Website</span>
                </Link>
              </div>
              <div className="px-3 py-1 flex flex-col text-xs">
                <span className="font-display font-bold text-[#121212] dark:text-[#F2F2EE] truncate">
                  {user?.name || 'Abrar Astafaraiz'}
                </span>
                <span className="font-mono-tech text-[#5B5954] dark:text-[#8C8C99] truncate text-[10px]">
                  {user?.email || 'astaabrar@gmail.com'}
                </span>
              </div>
              <button
                onClick={() => logout()}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#3B1820] transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white/95 dark:bg-[#14141B]/95 backdrop-blur-md border-b border-[#DCD6C8] dark:border-[#252532] px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#5B5954] hover:bg-[#EAE5D9] dark:text-[#B7B7C2] dark:hover:bg-[#1C1C26] shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 font-mono-tech text-xs text-[#5B5954] dark:text-[#8C8C99] min-w-0 truncate">
              <span className="hidden xs:inline">studio</span>
              <span className="hidden xs:inline">/</span>
              <span className="font-bold text-[#121212] dark:text-[#C8FF3D] capitalize truncate">
                {pathname.replace('/admin/', '').replace('/admin', 'overview')}
              </span>
            </div>
          </div>

          {/* Topbar Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleAdminTheme}
              aria-label="Ganti tema admin"
              className="p-2 rounded-xl text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#B7B7C2] dark:hover:text-[#C8FF3D] dark:hover:bg-[#1C1C26] transition-colors cursor-pointer"
            >
              {adminTheme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <Link
              href="/preview"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#3F3E3B] hover:text-[#2B5400] border border-[#DCD6C8] hover:bg-[#EAE5D9]/60 dark:text-[#B7B7C2] dark:hover:text-[#C8FF3D] dark:border-[#2B2B38] dark:hover:bg-[#1C1C26] transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </Link>

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#3F3E3B] hover:text-[#2B5400] border border-[#DCD6C8] hover:bg-[#EAE5D9]/60 dark:text-[#B7B7C2] dark:hover:text-[#C8FF3D] dark:border-[#2B2B38] dark:hover:bg-[#1C1C26] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Website</span>
            </Link>

            <SupabaseSyncModal />

            <Button
              variant="admin-primary"
              size="sm"
              onClick={handleQuickPublish}
              isLoading={isPublishing}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="text-xs font-display font-bold"
            >
              Publish
            </Button>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
