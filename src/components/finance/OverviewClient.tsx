'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Layers,
  Lightbulb,
  PieChart,
  Plus,
  Repeat,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ActivityList } from '@/components/finance/ActivityList';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import { QuickEntryMode, QuickEntrySheet } from '@/components/finance/QuickEntrySheet';
import { formatRupiah, WALLET_TYPE_LABELS } from '@/lib/finance/format';
import type { FinanceActivityItem, FinanceOverviewSnapshot } from '@/types/finance';

export function OverviewClient({ data }: { data: FinanceOverviewSnapshot }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<QuickEntryMode>('expense');
  const [editingTx, setEditingTx] = useState<
    Extract<FinanceActivityItem, { entry_kind: 'transaction' }> | null
  >(null);

  const activeWallets = data.wallets.filter((w) => !w.is_archived);
  const urgentAlerts = data.notifications.filter(
    (n) => n.severity === 'danger' || n.severity === 'warning'
  );

  const openQuickSheet = (mode: QuickEntryMode) => {
    setEditingTx(null);
    setSheetMode(mode);
    setSheetOpen(true);
  };

  const handleEditTx = (tx: Extract<FinanceActivityItem, { entry_kind: 'transaction' }>) => {
    setEditingTx(tx);
    setSheetMode(tx.transaction_type === 'income' ? 'income' : 'expense');
    setSheetOpen(true);
  };

  const budgetPct =
    data.budgetSummary.totalLimit > 0
      ? Math.round((data.budgetSummary.totalSpent / data.budgetSummary.totalLimit) * 100)
      : 0;

  const goalsPct =
    data.goalsSummary.totalTarget > 0
      ? Math.min(
          100,
          Math.round((data.goalsSummary.totalSaved / data.goalsSummary.totalTarget) * 100)
        )
      : 0;

  return (
    <div className="space-y-5">
      {data.migrationRequired && <MigrationNotice />}

      {/* Urgent In-App Alerts Strip */}
      {urgentAlerts.length > 0 && (
        <section aria-label="Peringatan Penting" className="space-y-2">
          {urgentAlerts.slice(0, 2).map((alert) => (
            <div
              key={alert.id}
              className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${
                alert.severity === 'danger'
                  ? 'bg-rose-500/10 border-rose-500/35'
                  : 'bg-amber-500/10 border-amber-500/35'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {alert.severity === 'danger' ? (
                  <AlertCircle className="w-4 h-4 text-[#C43D4B] dark:text-rose-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{alert.title}</p>
                  <p className="text-[11px] text-[#5B5954] dark:text-[#B7B7C2] truncate">
                    {alert.description}
                  </p>
                </div>
              </div>
              <Link
                href={alert.href}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38]"
              >
                <span>{alert.actionLabel}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          ))}
        </section>
      )}

      {/* 1. Hero Total Balance Card */}
      <section className="rounded-2xl bg-[#121212] text-[#F2F2EE] dark:bg-[#14141B] border border-[#121212] dark:border-[#252532] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#B7B7C2]">
              Total Saldo Aktif ({activeWallets.length} Dompet)
            </p>
            <h2 className="font-mono-tech text-2xl sm:text-3xl font-extrabold text-[#C8FF3D] tabular-nums mt-1">
              {formatRupiah(data.totalBalance)}
            </h2>
            <p className="text-[11px] text-[#B7B7C2] mt-1">
              Dihitung otomatis dari seluruh transaksi &amp; transfer
            </p>
          </div>

          {activeWallets.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="admin-primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => openQuickSheet('expense')}
                className="font-bold"
              >
                Pengeluaran
              </Button>
              <button
                type="button"
                onClick={() => openQuickSheet('income')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-[#F2F2EE] border border-white/15 transition-colors motion-reduce:transition-none cursor-pointer"
              >
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400" />
                <span>Pemasukan</span>
              </button>
              {activeWallets.length >= 2 && (
                <button
                  type="button"
                  onClick={() => openQuickSheet('transfer')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-[#F2F2EE] border border-white/15 transition-colors motion-reduce:transition-none cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#C8FF3D]" />
                  <span>Transfer</span>
                </button>
              )}
            </div>
          ) : (
            <Link
              href="/finance/wallets"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#C8FF3D] text-[#0B0B0F] hover:bg-[#B8F229] transition-colors motion-reduce:transition-none"
            >
              <Wallet className="w-4 h-4" />
              <span>Buat Dompet Pertama</span>
            </Link>
          )}
        </div>

        {/* Active Wallets Quick Strip */}
        {activeWallets.length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono-tech text-[#B7B7C2] uppercase tracking-wider">
                Rincian Dompet
              </span>
              <Link
                href="/finance/wallets"
                className="text-[11px] font-semibold text-[#C8FF3D] hover:underline inline-flex items-center gap-1"
              >
                <span>Kelola</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {activeWallets.map((w) => (
                <div
                  key={w.id}
                  className="min-w-[148px] rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 shrink-0"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: w.color }}
                    />
                    <span className="text-xs font-bold truncate">{w.name}</span>
                  </div>
                  <p className="font-mono-tech text-xs sm:text-sm font-bold tabular-nums text-[#F2F2EE] mt-1">
                    {formatRupiah(w.computed_balance)}
                  </p>
                  <p className="text-[10px] text-[#8C8C99] mt-0.5">
                    {WALLET_TYPE_LABELS[w.wallet_type] || w.wallet_type}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Monthly Summary Cards */}
      <section aria-label="Ringkasan Bulan Ini">
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h3 className="text-xs font-mono-tech uppercase tracking-wider font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Bulan Ini · {data.currentMonthLabel}
          </h3>
          <Link
            href="/finance/reports"
            className="text-xs font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline inline-flex items-center gap-1"
          >
            <span>Laporan Lengkap</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
              <ArrowDownLeft className="w-4 h-4 shrink-0" />
              <span>Pemasukan</span>
            </div>
            <p className="font-mono-tech text-sm sm:text-base font-extrabold tabular-nums mt-1.5 text-emerald-700 dark:text-emerald-400">
              {formatRupiah(data.monthlyIncome)}
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
            <div className="flex items-center gap-1.5 text-[#C43D4B] dark:text-rose-400 text-xs font-bold">
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span>Pengeluaran</span>
            </div>
            <p className="font-mono-tech text-sm sm:text-base font-extrabold tabular-nums mt-1.5 text-[#C43D4B] dark:text-rose-400">
              {formatRupiah(data.monthlyExpense)}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
            <div className="flex items-center gap-1.5 text-[#5B5954] dark:text-[#B7B7C2] text-xs font-bold">
              <TrendingUp className="w-4 h-4 shrink-0 text-[#2B5400] dark:text-[#C8FF3D]" />
              <span>Selisih Bersih</span>
            </div>
            <p
              className={`font-mono-tech text-sm sm:text-base font-extrabold tabular-nums mt-1.5 ${
                data.monthlyNet >= 0
                  ? 'text-[#121212] dark:text-[#F2F2EE]'
                  : 'text-[#C43D4B] dark:text-rose-400'
              }`}
            >
              {data.monthlyNet > 0 ? '+' : ''}
              {formatRupiah(data.monthlyNet)}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Planning & Advanced Tools Quick Grid */}
      {!data.migrationRequired && (
        <section aria-label="Perencanaan & Fitur Lanjutan" className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Category Budgets Snapshot */}
            <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
                  <h3 className="text-xs font-bold">Anggaran Bulan Ini</h3>
                </div>
                <Link
                  href="/finance/budgets"
                  className="text-xs font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline inline-flex items-center gap-1"
                >
                  <span>{data.budgetSummary.count > 0 ? 'Detail' : 'Atur'}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {data.planningMigrationRequired ? (
                <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
                  Jalankan migrasi Tahap 2 untuk mengaktifkan anggaran kategori.
                </p>
              ) : data.budgetSummary.count === 0 ? (
                <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
                  Belum ada anggaran bulan ini. Pasang batas pengeluaran per kategori dalam beberapa ketukan.
                </p>
              ) : (
                <>
                  <div>
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                      <span className="font-mono-tech font-extrabold tabular-nums">
                        {formatRupiah(data.budgetSummary.totalSpent)}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#5B5954] dark:text-[#8C8C99] tabular-nums">
                        / {formatRupiah(data.budgetSummary.totalLimit)} ({budgetPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EAE5D9] dark:bg-[#252532] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all motion-reduce:transition-none ${
                          data.budgetSummary.totalSpent > data.budgetSummary.totalLimit
                            ? 'bg-[#C43D4B]'
                            : budgetPct >= 80
                            ? 'bg-amber-500'
                            : 'bg-[#2B5400] dark:bg-[#C8FF3D]'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, budgetPct))}%` }}
                      />
                    </div>
                  </div>

                  {(data.budgetSummary.overCount > 0 || data.budgetSummary.warningCount > 0) && (
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {data.budgetSummary.overCount > 0
                          ? `${data.budgetSummary.overCount} kategori melebihi anggaran`
                          : `${data.budgetSummary.warningCount} kategori mendekati batas`}
                      </span>
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Savings Goals Snapshot */}
            <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
                  <h3 className="text-xs font-bold">Target Tabungan</h3>
                </div>
                <Link
                  href="/finance/goals"
                  className="text-xs font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline inline-flex items-center gap-1"
                >
                  <span>
                    {data.goalsSummary.activeCount + data.goalsSummary.reachedCount > 0
                      ? 'Kelola'
                      : 'Buat'}
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {data.planningMigrationRequired ? (
                <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
                  Jalankan migrasi Tahap 2 untuk mengaktifkan target tabungan.
                </p>
              ) : data.goalsSummary.activeCount + data.goalsSummary.reachedCount === 0 ? (
                <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
                  Belum ada target tabungan aktif. Buat target Dana Darurat atau impian Anda.
                </p>
              ) : (
                <>
                  <div>
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                      <span className="font-mono-tech font-extrabold tabular-nums">
                        {formatRupiah(data.goalsSummary.totalSaved)}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#5B5954] dark:text-[#8C8C99] tabular-nums">
                        / {formatRupiah(data.goalsSummary.totalTarget)} ({goalsPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EAE5D9] dark:bg-[#252532] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2B5400] dark:bg-[#C8FF3D] transition-all motion-reduce:transition-none"
                        style={{ width: `${goalsPct}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
                    {data.goalsSummary.activeCount} target berjalan ·{' '}
                    {data.goalsSummary.reachedCount} tercapai
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Tahap 3 Quick Module Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <Link
              href="/finance/calendar"
              className="rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] p-3 flex items-center gap-2.5 transition-colors motion-reduce:transition-none"
            >
              <CalendarDays className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">Kalender</p>
                <p className="text-[10px] text-[#5B5954] dark:text-[#8C8C99] truncate">
                  Arus harian
                </p>
              </div>
            </Link>

            <Link
              href="/finance/recurring"
              className="rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] p-3 flex items-center gap-2.5 transition-colors motion-reduce:transition-none"
            >
              <Repeat className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">Berulang</p>
                <p className="text-[10px] text-[#5B5954] dark:text-[#8C8C99] truncate">
                  {data.dueRecurringCount > 0
                    ? `${data.dueRecurringCount} jatuh tempo`
                    : 'Tagihan rutin'}
                </p>
              </div>
            </Link>

            <Link
              href="/finance/allocation"
              className="rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] p-3 flex items-center gap-2.5 transition-colors motion-reduce:transition-none"
            >
              <Layers className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">Alokasi Dana</p>
                <p className="text-[10px] text-[#5B5954] dark:text-[#8C8C99] truncate">
                  Pos 50/30/20
                </p>
              </div>
            </Link>

            <Link
              href="/finance/reports"
              className="rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] p-3 flex items-center gap-2.5 transition-colors motion-reduce:transition-none"
            >
              <BarChart3 className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">Laporan</p>
                <p className="text-[10px] text-[#5B5954] dark:text-[#8C8C99] truncate">
                  Tren &amp; insight
                </p>
              </div>
            </Link>
          </div>

          {/* Compact Smart Insight Preview */}
          {data.insights.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Lightbulb className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-bold">{data.insights[0].title}</p>
                  <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] mt-0.5">
                    {data.insights[0].detail}
                  </p>
                </div>
              </div>
              <Link
                href="/finance/reports"
                className="shrink-0 text-xs font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline"
              >
                Insight &rarr;
              </Link>
            </div>
          )}
        </section>
      )}

      {/* 4. Latest 10 Transactions */}
      <section className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#EAE5D9] dark:border-[#22222E] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">10 Aktivitas Terakhir</h3>
            <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
              Transaksi terbaru &amp; mutasi antar dompet
            </p>
          </div>
          <Link
            href="/finance/transactions"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline"
          >
            <span>Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <ActivityList
          entries={data.recentEntries}
          emptyMessage="Belum ada transaksi. Ketuk tombol + untuk mencatat dalam beberapa detik."
          onEditTransaction={handleEditTx}
        />
      </section>

      {/* Mobile Floating Quick Add FAB */}
      {activeWallets.length > 0 && (
        <button
          type="button"
          onClick={() => openQuickSheet('expense')}
          aria-label="Catat transaksi baru"
          className="lg:hidden fixed right-4 bottom-20 z-30 w-13 h-13 rounded-2xl bg-[#C8FF3D] text-[#0B0B0F] shadow-lg border border-[#121212]/15 flex items-center justify-center active:scale-95 transition-transform motion-reduce:transition-none cursor-pointer"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      )}

      <QuickEntrySheet
        isOpen={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingTx(null);
        }}
        wallets={data.wallets}
        categories={data.categories}
        initialMode={sheetMode}
        editingTransaction={editingTx}
      />
    </div>
  );
}
