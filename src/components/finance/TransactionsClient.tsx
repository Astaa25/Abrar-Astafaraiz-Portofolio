'use client';

import React, { useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  Plus,
  Search,
  Tags,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ActivityList } from '@/components/finance/ActivityList';
import { CategoryManagerModal } from '@/components/finance/CategoryManagerModal';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import { QuickEntryMode, QuickEntrySheet } from '@/components/finance/QuickEntrySheet';
import {
  formatMonthLabel,
  formatRupiah,
  getCurrentJakartaMonthKey,
} from '@/lib/finance/format';
import type {
  FinanceActivityItem,
  FinanceTransactionsPageData,
} from '@/types/finance';

const TYPE_OPTIONS: Array<{ value: 'all' | 'expense' | 'income' | 'transfer'; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'expense', label: 'Keluar' },
  { value: 'income', label: 'Masuk' },
  { value: 'transfer', label: 'Transfer' },
];

export function TransactionsClient({ data }: { data: FinanceTransactionsPageData }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isFiltering, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(data.searchQuery);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<QuickEntryMode>('expense');
  const [editingTx, setEditingTx] = useState<
    Extract<FinanceActivityItem, { entry_kind: 'transaction' }> | null
  >(null);

  const activeWallets = data.wallets.filter((w) => !w.is_archived);

  const updateFilter = (patch: Partial<{
    month: string;
    type: string;
    wallet: string;
    q: string;
  }>) => {
    const params = new URLSearchParams();
    const nextMonth = patch.month ?? data.selectedMonth;
    const nextType = patch.type ?? data.selectedType;
    const nextWallet = patch.wallet ?? data.selectedWalletId;
    const nextQ = (patch.q ?? searchInput).trim();

    if (nextMonth) params.set('month', nextMonth);
    if (nextType && nextType !== 'all') params.set('type', nextType);
    if (nextWallet && nextWallet !== 'all') params.set('wallet', nextWallet);
    if (nextQ) params.set('q', nextQ);

    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname || '/finance/transactions');
    });
  };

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

  return (
    <div className="space-y-4">
      {data.migrationRequired && <MigrationNotice />}

      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">Riwayat Transaksi</h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            {formatMonthLabel(data.selectedMonth)} · {data.entries.length} entri
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!data.migrationRequired && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Tags className="w-3.5 h-3.5" />}
              onClick={() => setCategoryModalOpen(true)}
            >
              Kategori
            </Button>
          )}
          {activeWallets.length >= 2 && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeftRight className="w-3.5 h-3.5" />}
              onClick={() => openQuickSheet('transfer')}
            >
              Transfer
            </Button>
          )}
          <Button
            variant="admin-primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => openQuickSheet('expense')}
            className="font-bold"
          >
            Catat
          </Button>
        </div>
      </div>

      {/* Filter Card */}
      <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-3.5 sm:p-4 space-y-3">
        {/* Type Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532]">
            {TYPE_OPTIONS.map((opt) => {
              const active = data.selectedType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateFilter({ type: opt.value })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
                    active
                      ? 'bg-[#121212] text-[#C8FF3D] dark:bg-[#C8FF3D] dark:text-[#0B0B0F]'
                      : 'text-[#5B5954] dark:text-[#B7B7C2]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="month"
              aria-label="Filter bulan"
              value={data.selectedMonth === 'all' ? '' : data.selectedMonth}
              onChange={(e) =>
                updateFilter({ month: e.target.value || getCurrentJakartaMonthKey() })
              }
              className="rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-[#F4F1EA] dark:bg-[#0B0B0F] px-2.5 py-1.5 text-xs font-mono-tech focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
            />
            <button
              type="button"
              onClick={() =>
                updateFilter({
                  month:
                    data.selectedMonth === 'all' ? getCurrentJakartaMonthKey() : 'all',
                })
              }
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors motion-reduce:transition-none cursor-pointer ${
                data.selectedMonth === 'all'
                  ? 'bg-[#C8FF3D] text-[#0B0B0F] border-[#121212]/15 font-bold'
                  : 'border-[#DCD6C8] dark:border-[#2C2C3A] text-[#5B5954] dark:text-[#B7B7C2]'
              }`}
            >
              Semua Bulan
            </button>
          </div>
        </div>

        {/* Wallet & Search Row */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <div className="sm:col-span-2">
            <select
              aria-label="Filter dompet"
              value={data.selectedWalletId}
              onChange={(e) => updateFilter({ wallet: e.target.value })}
              className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-[#F4F1EA] dark:bg-[#0B0B0F] px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
            >
              <option value="all">Semua Dompet</option>
              {data.wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.is_archived ? '(Arsip)' : ''}
                </option>
              ))}
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ q: searchInput });
            }}
            className="sm:col-span-3 relative flex items-center"
          >
            <Search className="w-3.5 h-3.5 text-[#5B5954] dark:text-[#8C8C99] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari kategori, catatan, dompet..."
              className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-[#F4F1EA] dark:bg-[#0B0B0F] pl-8 pr-16 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateFilter({ q: '' });
                }}
                aria-label="Bersihkan pencarian"
                className="absolute right-12 p-1 text-[#5B5954] hover:text-[#121212] dark:text-[#8C8C99] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38] cursor-pointer"
            >
              Cari
            </button>
          </form>
        </div>
      </div>

      {/* Filtered Totals Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-3">
          <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99]">
            Masuk
          </span>
          <span className="font-mono-tech text-xs sm:text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatRupiah(data.filteredIncome)}
          </span>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-3">
          <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99]">
            Keluar
          </span>
          <span className="font-mono-tech text-xs sm:text-sm font-bold tabular-nums text-[#C43D4B] dark:text-rose-400">
            {formatRupiah(data.filteredExpense)}
          </span>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-3">
          <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99]">
            Transfer
          </span>
          <span className="font-mono-tech text-xs sm:text-sm font-bold tabular-nums">
            {formatRupiah(data.filteredTransferTotal)}
          </span>
        </div>
      </div>

      {/* Entries List */}
      <section
        className={`rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] overflow-hidden transition-opacity motion-reduce:transition-none ${
          isFiltering ? 'opacity-60' : 'opacity-100'
        }`}
      >
        <ActivityList
          entries={data.entries}
          emptyMessage="Tidak ada transaksi pada filter yang dipilih."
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

      <CategoryManagerModal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        categories={data.categories}
        initialKind="expense"
      />
    </div>
  );
}

