'use client';

import React, { useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Lightbulb,
  TrendingUp,
} from 'lucide-react';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import {
  formatCompactRupiah,
  formatRupiah,
  getCurrentJakartaMonthKey,
} from '@/lib/finance/format';
import type { FinanceReportsPageData } from '@/types/finance';

export function ReportsClient({ data }: { data: FinanceReportsPageData }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isFiltering, startTransition] = useTransition();

  const maxTrendValue = Math.max(
    1,
    ...data.trend6Months.flatMap((m) => [m.income, m.expense])
  );

  const handleMonthChange = (nextMonth: string) => {
    const m = nextMonth || getCurrentJakartaMonthKey();
    startTransition(() => {
      router.replace(`${pathname}?month=${encodeURIComponent(m)}`);
    });
  };

  return (
    <div
      className={`space-y-5 transition-opacity motion-reduce:transition-none ${
        isFiltering ? 'opacity-65' : 'opacity-100'
      }`}
    >
      {data.migrationRequired && <MigrationNotice />}

      {/* Header & Month Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">
            Laporan &amp; Insight Keuangan
          </h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            Analisis arus kas, tren 6 bulan, dan komposisi kategori · {data.selectedMonthLabel}
          </p>
        </div>

        <input
          type="month"
          aria-label="Pilih bulan laporan"
          value={data.selectedMonth}
          onChange={(e) => handleMonthChange(e.target.value)}
          className="rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-1.5 text-xs font-mono-tech font-bold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
        />
      </div>

      {/* 1. Key Financial Health Metrics */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
          <span className="flex items-center gap-1 text-[10px] font-mono-tech uppercase text-emerald-700 dark:text-emerald-400 font-bold">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            Pemasukan
          </span>
          <p className="font-mono-tech text-sm sm:text-base font-extrabold tabular-nums mt-1">
            {formatRupiah(data.monthlyIncome)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
          <span className="flex items-center gap-1 text-[10px] font-mono-tech uppercase text-[#C43D4B] dark:text-rose-400 font-bold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            Pengeluaran
          </span>
          <p className="font-mono-tech text-sm sm:text-base font-extrabold tabular-nums mt-1">
            {formatRupiah(data.monthlyExpense)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
          <span className="flex items-center gap-1 text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99] font-bold">
            <TrendingUp className="w-3.5 h-3.5 text-[#2B5400] dark:text-[#C8FF3D]" />
            Savings Rate
          </span>
          <p
            className={`font-mono-tech text-sm sm:text-base font-extrabold tabular-nums mt-1 ${
              data.savingsRatePct >= 20
                ? 'text-emerald-700 dark:text-emerald-400'
                : data.savingsRatePct < 0
                ? 'text-[#C43D4B] dark:text-rose-400'
                : ''
            }`}
          >
            {data.monthlyIncome > 0 ? `${data.savingsRatePct}%` : '—'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
          <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99] font-bold">
            Rata-rata / Hari
          </span>
          <p className="font-mono-tech text-sm sm:text-base font-extrabold tabular-nums mt-1">
            {formatRupiah(data.dailyAverageExpense)}
          </p>
        </div>
      </section>

      {/* 2. Automated Financial Insights */}
      {data.insights.length > 0 && (
        <section className="rounded-2xl bg-[#121212] text-[#F2F2EE] dark:bg-[#14141B] border border-[#121212] dark:border-[#252532] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-[#C8FF3D]" />
            <h3 className="text-xs font-mono-tech uppercase tracking-wider font-bold text-[#C8FF3D]">
              Insight Otomatis · {data.selectedMonthLabel}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {data.insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1"
              >
                <p
                  className={`text-xs font-bold ${
                    ins.tone === 'positive'
                      ? 'text-emerald-400'
                      : ins.tone === 'warning'
                      ? 'text-amber-300'
                      : 'text-[#F2F2EE]'
                  }`}
                >
                  {ins.title}
                </p>
                <p className="text-[11px] text-[#B7B7C2] leading-relaxed">{ins.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. 6-Month Cashflow Comparison Bar Chart */}
      <section className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#2B5400] dark:text-[#C8FF3D]" />
            <h3 className="text-sm font-bold">Tren Arus Kas 6 Bulan</h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
              Masuk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#C43D4B]" />
              Keluar
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44 pt-4 border-b border-[#EAE5D9] dark:border-[#22222E] pb-2">
          {data.trend6Months.map((pt) => {
            const incHeight = Math.max(
              pt.income > 0 ? 6 : 2,
              Math.round((pt.income / maxTrendValue) * 100)
            );
            const expHeight = Math.max(
              pt.expense > 0 ? 6 : 2,
              Math.round((pt.expense / maxTrendValue) * 100)
            );
            const isSelected = pt.monthKey === data.selectedMonth;

            return (
              <div key={pt.monthKey} className="flex flex-col items-center h-full justify-end gap-1.5">
                <div className="flex items-end justify-center gap-1 sm:gap-1.5 w-full h-32">
                  <div
                    title={`Masuk ${pt.shortLabel}: ${formatRupiah(pt.income)}`}
                    style={{ height: `${incHeight}%` }}
                    className="w-3 sm:w-4 rounded-t-md bg-emerald-600 transition-all motion-reduce:transition-none"
                  />
                  <div
                    title={`Keluar ${pt.shortLabel}: ${formatRupiah(pt.expense)}`}
                    style={{ height: `${expHeight}%` }}
                    className="w-3 sm:w-4 rounded-t-md bg-[#C43D4B] transition-all motion-reduce:transition-none"
                  />
                </div>
                <span
                  className={`font-mono-tech text-[10px] ${
                    isSelected
                      ? 'font-extrabold text-[#2B5400] dark:text-[#C8FF3D]'
                      : 'text-[#5B5954] dark:text-[#8C8C99]'
                  }`}
                >
                  {pt.shortLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
          {data.trend6Months.slice(-3).map((pt) => (
            <div
              key={`summary-${pt.monthKey}`}
              className="rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] px-3 py-2 flex items-center justify-between"
            >
              <span className="font-semibold">{pt.shortLabel}</span>
              <span
                className={`font-mono-tech font-bold tabular-nums ${
                  pt.net >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[#C43D4B] dark:text-rose-400'
                }`}
              >
                {pt.net > 0 ? '+' : ''}
                {formatCompactRupiah(pt.net)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Category Breakdown (Expense & Income) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold">Distribusi Pengeluaran</h3>
          {data.expenseByCategory.length === 0 ? (
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] py-4">
              Belum ada pengeluaran di {data.selectedMonthLabel}.
            </p>
          ) : (
            <div className="space-y-3">
              {data.expenseByCategory.map((item) => (
                <div key={item.category_id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="flex items-center gap-1.5 font-semibold truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.category_color }}
                      />
                      <span className="truncate">{item.category_name}</span>
                      <span className="text-[10px] text-[#5B5954] dark:text-[#8C8C99]">
                        ({item.tx_count}x)
                      </span>
                    </span>
                    <span className="font-mono-tech font-bold tabular-nums shrink-0">
                      {formatRupiah(item.amount)} ({item.share_pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EAE5D9] dark:bg-[#252532] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(3, item.share_pct)}%`,
                        backgroundColor: item.category_color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold">Sumber Pemasukan</h3>
          {data.incomeByCategory.length === 0 ? (
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] py-4">
              Belum ada pemasukan di {data.selectedMonthLabel}.
            </p>
          ) : (
            <div className="space-y-3">
              {data.incomeByCategory.map((item) => (
                <div key={item.category_id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="flex items-center gap-1.5 font-semibold truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.category_color }}
                      />
                      <span className="truncate">{item.category_name}</span>
                      <span className="text-[10px] text-[#5B5954] dark:text-[#8C8C99]">
                        ({item.tx_count}x)
                      </span>
                    </span>
                    <span className="font-mono-tech font-bold tabular-nums shrink-0 text-emerald-700 dark:text-emerald-400">
                      {formatRupiah(item.amount)} ({item.share_pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EAE5D9] dark:bg-[#252532] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(3, item.share_pct)}%`,
                        backgroundColor: item.category_color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

