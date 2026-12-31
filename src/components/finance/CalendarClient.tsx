'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Repeat,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/ToastContext';
import { ActivityList } from '@/components/finance/ActivityList';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import { QuickEntryMode, QuickEntrySheet } from '@/components/finance/QuickEntrySheet';
import { executeRecurringAction } from '@/lib/finance/actions';
import {
  formatCompactRupiah,
  formatRupiah,
  formatShortDate,
  getNextMonthKey,
  getPreviousMonthKey,
} from '@/lib/finance/format';
import type {
  FinanceActivityItem,
  FinanceCalendarPageData,
  FinanceRecurringWithMeta,
} from '@/types/finance';

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function CalendarClient({ data }: { data: FinanceCalendarPageData }) {
  const router = useRouter();
  const pathname = usePathname();
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const defaultSelectedDate = useMemo(() => {
    if (data.todayISO.startsWith(data.selectedMonth)) return data.todayISO;
    const firstActive = data.days.find(
      (d) => d.entries.length > 0 || d.recurringDue.length > 0
    );
    return firstActive?.date || `${data.selectedMonth}-01`;
  }, [data.todayISO, data.selectedMonth, data.days]);

  const [selectedDate, setSelectedDate] = useState<string>(defaultSelectedDate);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<QuickEntryMode>('expense');
  const [editingTx, setEditingTx] = useState<
    Extract<FinanceActivityItem, { entry_kind: 'transaction' }> | null
  >(null);

  const activeDate = selectedDate.startsWith(data.selectedMonth)
    ? selectedDate
    : defaultSelectedDate;

  const selectedDayData = useMemo(
    () => data.days.find((d) => d.date === activeDate) || data.days[0],
    [data.days, activeDate]
  );

  const activeWallets = data.wallets.filter((w) => !w.is_archived);

  const navigateMonth = (nextMonth: string) => {
    startTransition(() => {
      router.replace(`${pathname}?month=${encodeURIComponent(nextMonth)}`);
    });
  };

  const handleExecuteRecurring = (rec: FinanceRecurringWithMeta) => {
    startTransition(async () => {
      const res = await executeRecurringAction({
        id: rec.id,
        execution_date: rec.next_due_date,
      });
      if (!res.ok) {
        error(res.error || 'Gagal mencatat jadwal berulang.');
        return;
      }
      success(`"${rec.title}" dicatat ke tanggal ${formatShortDate(rec.next_due_date)}.`);
    });
  };

  const emptyCells = Array.from({ length: data.firstWeekdayOffset }, (_, idx) => idx);

  return (
    <div className="space-y-5">
      {data.migrationRequired && <MigrationNotice />}

      {/* Header & Month Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">Kalender Arus Kas</h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            {data.selectedMonthLabel} · {data.activeDaysCount} hari beraktivitas
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigateMonth(getPreviousMonthKey(data.selectedMonth))}
            aria-label="Bulan sebelumnya"
            className="p-2 rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2C2C3A] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="month"
            aria-label="Pilih bulan kalender"
            value={data.selectedMonth}
            onChange={(e) => {
              if (e.target.value) navigateMonth(e.target.value);
            }}
            className="rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-1.5 text-xs font-mono-tech font-bold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
          />
          <button
            type="button"
            onClick={() => navigateMonth(getNextMonthKey(data.selectedMonth))}
            aria-label="Bulan berikutnya"
            className="p-2 rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2C2C3A] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <section className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 mb-2">
          {WEEKDAY_HEADERS.map((day) => (
            <div
              key={day}
              className="text-center text-[10px] sm:text-xs font-mono-tech font-bold uppercase text-[#5B5954] dark:text-[#8C8C99] py-1"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {emptyCells.map((idx) => (
            <div key={`empty-${idx}`} className="min-h-[54px] sm:min-h-[72px]" />
          ))}

          {data.days.map((day) => {
            const isSelected = day.date === activeDate;
            const isToday = day.date === data.todayISO;
            const hasRecurring = day.recurringDue.length > 0;

            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDate(day.date)}
                className={`min-h-[54px] sm:min-h-[72px] rounded-xl p-1.5 text-left flex flex-col justify-between border transition-colors motion-reduce:transition-none cursor-pointer ${
                  isSelected
                    ? 'bg-[#121212] text-[#F2F2EE] border-[#121212] dark:bg-[#C8FF3D]/15 dark:border-[#C8FF3D]'
                    : isToday
                    ? 'bg-[#C8FF3D]/25 dark:bg-[#C8FF3D]/10 border-[#2B5400]/40 dark:border-[#C8FF3D]/40'
                    : 'bg-[#F4F1EA]/55 dark:bg-[#0B0B0F]/60 border-transparent hover:border-[#DCD6C8] dark:hover:border-[#2C2C3A]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`font-mono-tech text-xs font-bold ${
                      isSelected
                        ? 'text-[#C8FF3D]'
                        : 'text-[#121212] dark:text-[#F2F2EE]'
                    }`}
                  >
                    {day.dayOfMonth}
                  </span>
                  {hasRecurring && (
                    <span
                      title={`${day.recurringDue.length} jadwal berulang`}
                      className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                    />
                  )}
                </div>

                <div className="space-y-0.5 w-full overflow-hidden">
                  {day.income > 0 && (
                    <span className="block font-mono-tech text-[9px] sm:text-[10px] font-bold text-emerald-600 dark:text-emerald-400 truncate">
                      +{formatCompactRupiah(day.income).replace('Rp ', '')}
                    </span>
                  )}
                  {day.expense > 0 && (
                    <span
                      className={`block font-mono-tech text-[9px] sm:text-[10px] font-bold truncate ${
                        isSelected
                          ? 'text-rose-300'
                          : 'text-[#C43D4B] dark:text-rose-400'
                      }`}
                    >
                      -{formatCompactRupiah(day.expense).replace('Rp ', '')}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Day Detail Drawer */}
      {selectedDayData && (
        <section className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#EAE5D9] dark:border-[#22222E] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">{formatShortDate(selectedDayData.date)}</h3>
              <p className="text-[11px] font-mono-tech text-[#5B5954] dark:text-[#8C8C99]">
                Masuk {formatRupiah(selectedDayData.income)} · Keluar{' '}
                {formatRupiah(selectedDayData.expense)}
              </p>
            </div>

            {activeWallets.length > 0 && (
              <Button
                variant="admin-primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => {
                  setEditingTx(null);
                  setSheetMode('expense');
                  setSheetOpen(true);
                }}
                className="font-bold"
              >
                Catat di Tanggal Ini
              </Button>
            )}
          </div>

          {/* Recurring items due on selected date */}
          {selectedDayData.recurringDue.length > 0 && (
            <div className="px-4 sm:px-5 py-3 bg-amber-500/10 border-b border-amber-500/20 space-y-2">
              <p className="text-[11px] font-mono-tech uppercase font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5" />
                <span>Jadwal Berulang Jatuh Tempo Hari Ini</span>
              </p>
              {selectedDayData.recurringDue.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-semibold truncate">
                    {rec.title} ({formatRupiah(rec.amount)})
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={isPending}
                    onClick={() => handleExecuteRecurring(rec)}
                  >
                    Catat Sekarang
                  </Button>
                </div>
              ))}
            </div>
          )}

          <ActivityList
            entries={selectedDayData.entries}
            emptyMessage="Tidak ada transaksi tercatat pada tanggal ini."
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setSheetMode(tx.transaction_type === 'income' ? 'income' : 'expense');
              setSheetOpen(true);
            }}
          />
        </section>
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
        initialDate={activeDate}
        editingTransaction={editingTx}
      />
    </div>
  );
}

