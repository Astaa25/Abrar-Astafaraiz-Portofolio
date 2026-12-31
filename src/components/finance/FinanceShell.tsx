'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Layers,
  LayoutGrid,
  ListOrdered,
  LogOut,
  Moon,
  PieChart,
  Repeat,
  ShieldCheck,
  Sun,
  Target,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-context';
import { useTheme } from '@/lib/theme/theme-context';

const ALL_NAV_ITEMS = [
  { label: 'Ringkasan', href: '/finance', icon: LayoutGrid },
  { label: 'Transaksi', href: '/finance/transactions', icon: ListOrdered },
  { label: 'Kalender', href: '/finance/calendar', icon: CalendarDays },
  { label: 'Berulang', href: '/finance/recurring', icon: Repeat },
  { label: 'Anggaran', href: '/finance/budgets', icon: PieChart },
  { label: 'Tabungan', href: '/finance/goals', icon: Target },
  { label: 'Alokasi', href: '/finance/allocation', icon: Layers },
  { label: 'Laporan', href: '/finance/reports', icon: BarChart3 },
  { label: 'Dompet', href: '/finance/wallets', icon: Wallet },
];

const MOBILE_DOCK_ITEMS = [
  { label: 'Ringkasan', href: '/finance', icon: LayoutGrid },
  { label: 'Transaksi', href: '/finance/transactions', icon: ListOrdered },
  { label: 'Kalender', href: '/finance/calendar', icon: CalendarDays },
  { label: 'Anggaran', href: '/finance/budgets', icon: PieChart },
  { label: 'Laporan', href: '/finance/reports', icon: BarChart3 },
];

export function FinanceShell({
  children,
  notificationSlot,
}: {
  children: React.ReactNode;
  notificationSlot?: React.ReactNode;
}) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { adminTheme, toggleAdminTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();

  // Enforce client-side session & 15-minute idle auto-logout sync on /finance
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/adalah/login?redirect=${encodeURIComponent(pathname || '/finance')}`);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F1EA] dark:bg-[#0B0B0F] text-[#121212] dark:text-[#F2F2EE] font-[family-name:var(--font-jakarta)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#2B5400] dark:border-[#C8FF3D] border-t-transparent rounded-full motion-safe:animate-spin" />
          <p className="font-mono-tech text-xs font-semibold text-[#5B5954] dark:text-[#8C8C99]">
            Memverifikasi sesi privat...
          </p>
        </div>
      </div>
    );
  }

  const matchedNav =
    ALL_NAV_ITEMS.find((item) =>
      item.href === '/finance' ? pathname === '/finance' : pathname?.startsWith(item.href)
    ) || ALL_NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F4F1EA] dark:bg-[#0B0B0F] text-[#121212] dark:text-[#F2F2EE] font-[family-name:var(--font-jakarta)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 flex-col fixed inset-y-0 left-0 bg-white dark:bg-[#14141B] border-r border-[#DCD6C8] dark:border-[#252532] z-30">
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#DCD6C8] dark:border-[#252532]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#C8FF3D] text-[#0B0B0F]">
                <Wallet className="w-4 h-4" />
              </span>
              <h1 className="font-display font-extrabold text-sm truncate">Personal Finance</h1>
            </div>
            <p className="font-mono-tech text-[10px] text-[#2B5400] dark:text-[#C8FF3D] font-bold mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>PRIVATE LEDGER</span>
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3.5 space-y-1" aria-label="Navigasi Keuangan">
          {ALL_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/finance'
                ? pathname === '/finance'
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors motion-reduce:transition-none ${
                  isActive
                    ? 'bg-[#C8FF3D] text-[#0B0B0F] font-bold shadow-xs'
                    : 'text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9]/70 dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE] dark:hover:bg-[#1C1C26]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DCD6C8] dark:border-[#252532] space-y-2">
          <Link
            href="/admin"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9]/70 dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE] dark:hover:bg-[#1C1C26] transition-colors motion-reduce:transition-none"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke CMS</span>
          </Link>

          <div className="px-3 py-1 flex flex-col text-xs">
            <span className="font-bold truncate">{user?.name || 'Abrar Astafaraiz'}</span>
            <span className="font-mono-tech text-[10px] text-[#5B5954] dark:text-[#8C8C99] truncate">
              {user?.email}
            </span>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#3B1820] transition-colors motion-reduce:transition-none cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-60 flex flex-col min-h-screen min-w-0">
        {/* Compact Sticky Topbar */}
        <header className="bg-white/95 dark:bg-[#14141B]/95 backdrop-blur-md border-b border-[#DCD6C8] dark:border-[#252532] sticky top-0 z-20">
          <div className="h-14 px-4 sm:px-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href="/admin"
                aria-label="Kembali ke Admin CMS"
                className="lg:hidden p-1.5 -ml-1.5 rounded-xl text-[#5B5954] hover:bg-[#EAE5D9] dark:text-[#B7B7C2] dark:hover:bg-[#1C1C26]"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <span className="lg:hidden inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#C8FF3D] text-[#0B0B0F] shrink-0">
                <Wallet className="w-3.5 h-3.5" />
              </span>
              <div className="flex items-center gap-1.5 font-mono-tech text-xs truncate">
                <span className="text-[#5B5954] dark:text-[#8C8C99] hidden sm:inline">finance /</span>
                <span className="font-bold text-[#121212] dark:text-[#C8FF3D] truncate">
                  {matchedNav.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono-tech font-semibold bg-[#EAE5D9] dark:bg-[#1C1C26] text-[#5B5954] dark:text-[#B7B7C2] mr-1">
                <ShieldCheck className="w-3 h-3 text-[#2B5400] dark:text-[#C8FF3D]" />
                Idle lock 15m
              </span>

              {notificationSlot}

              <button
                type="button"
                onClick={toggleAdminTheme}
                aria-label="Ganti tema tampilan"
                className="p-2 rounded-xl text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#B7B7C2] dark:hover:text-[#C8FF3D] dark:hover:bg-[#1C1C26] transition-colors motion-reduce:transition-none cursor-pointer"
              >
                {adminTheme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => logout()}
                aria-label="Keluar sesi"
                className="lg:hidden p-2 rounded-xl text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#3B1820] transition-colors motion-reduce:transition-none cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Scrollable Quick Menu Pills (All 9 Modules 1-Tap Accessible) */}
          <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar">
            {ALL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/finance'
                  ? pathname === '/finance'
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={`pill-${item.href}`}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 border transition-colors motion-reduce:transition-none ${
                    isActive
                      ? 'bg-[#121212] text-[#C8FF3D] border-[#121212] dark:bg-[#C8FF3D] dark:text-[#0B0B0F] dark:border-[#C8FF3D] font-bold'
                      : 'bg-[#F4F1EA] dark:bg-[#0B0B0F] border-[#DCD6C8] dark:border-[#252532] text-[#5B5954] dark:text-[#B7B7C2]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </header>

        {/* Page Body (extra bottom padding on mobile for bottom nav) */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-4xl w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile 5-Tab Primary Bottom Dock */}
      <nav
        aria-label="Navigasi Bawah Keuangan"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#14141B]/95 backdrop-blur-md border-t border-[#DCD6C8] dark:border-[#252532] px-1 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-15 max-w-lg mx-auto">
          {MOBILE_DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/finance'
                ? pathname === '/finance'
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors motion-reduce:transition-none ${
                  isActive
                    ? 'text-[#2B5400] dark:text-[#C8FF3D] font-bold'
                    : 'text-[#5B5954] dark:text-[#8C8C99]'
                }`}
              >
                <span
                  className={`px-2.5 py-1 rounded-full ${
                    isActive ? 'bg-[#C8FF3D]/30 dark:bg-[#C8FF3D]/15' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
