'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  Check,
  Plus,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/ToastContext';
import {
  createCategoryAction,
  createTransactionAction,
  createTransferAction,
  updateTransactionAction,
} from '@/lib/finance/actions';
import {
  formatPlainThousand,
  formatRupiah,
  getJakartaTodayISO,
  parseRupiahDigits,
} from '@/lib/finance/format';
import type {
  FinanceActivityItem,
  FinanceCategoryRow,
  FinanceWalletWithBalance,
} from '@/types/finance';

export type QuickEntryMode = 'expense' | 'income' | 'transfer';

interface QuickEntrySheetProps {
  isOpen: boolean;
  onClose: () => void;
  wallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
  initialMode?: QuickEntryMode;
  initialDate?: string;
  editingTransaction?: Extract<FinanceActivityItem, { entry_kind: 'transaction' }> | null;
}

const QUICK_AMOUNTS = [10_000, 20_000, 50_000, 100_000];

function QuickEntryFormBody({
  onClose,
  activeWallets,
  categories,
  initialMode,
  initialDate,
  editingTransaction,
}: {
  onClose: () => void;
  activeWallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
  initialMode: QuickEntryMode;
  initialDate?: string;
  editingTransaction: Extract<FinanceActivityItem, { entry_kind: 'transaction' }> | null;
}) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const defaultMode: QuickEntryMode = editingTransaction
    ? editingTransaction.transaction_type === 'income'
      ? 'income'
      : 'expense'
    : initialMode;

  const [mode, setMode] = useState<QuickEntryMode>(defaultMode);
  const [amountInput, setAmountInput] = useState(() =>
    editingTransaction ? formatPlainThousand(editingTransaction.amount) : ''
  );
  const [walletId, setWalletId] = useState(
    () => editingTransaction?.wallet_id || activeWallets[0]?.id || ''
  );
  const [toWalletId, setToWalletId] = useState(() => activeWallets[1]?.id || '');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    () => editingTransaction?.category_id || ''
  );
  const [date, setDate] = useState(
    () => editingTransaction?.date || initialDate || getJakartaTodayISO()
  );
  const [note, setNote] = useState(() => editingTransaction?.note || '');

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const isEditingOpening = editingTransaction?.transaction_type === 'opening';

  const visibleCategories = useMemo(() => {
    if (mode === 'transfer') return [];
    return categories.filter((c) => !c.is_archived && c.kind === mode);
  }, [categories, mode]);

  const effectiveCategoryId = useMemo(() => {
    if (mode === 'transfer' || isEditingOpening) return '';
    if (visibleCategories.some((c) => c.id === selectedCategoryId)) {
      return selectedCategoryId;
    }
    return visibleCategories[0]?.id || '';
  }, [mode, isEditingOpening, visibleCategories, selectedCategoryId]);

  const parsedAmount = parseRupiahDigits(amountInput);

  const handleAddQuickAmount = (delta: number) => {
    setAmountInput(formatPlainThousand(parsedAmount + delta));
  };

  const handleCreateInlineCategory = () => {
    if (!newCategoryName.trim() || mode === 'transfer') return;
    startTransition(async () => {
      const res = await createCategoryAction({
        name: newCategoryName.trim(),
        kind: mode,
        color: mode === 'income' ? '#15803D' : '#D97706',
        icon: 'Tag',
      });
      if (!res.ok) {
        error(res.error || 'Gagal membuat kategori.');
        return;
      }
      if (res.data?.id) {
        setSelectedCategoryId(res.data.id);
      }
      setNewCategoryName('');
      setShowNewCategory(false);
      success('Kategori baru ditambahkan.');
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (parsedAmount <= 0) {
      error('Masukkan nominal lebih dari Rp 0.');
      return;
    }

    if (!walletId) {
      error('Buat atau pilih dompet terlebih dahulu.');
      return;
    }

    startTransition(async () => {
      if (editingTransaction) {
        const txType = isEditingOpening
          ? 'opening'
          : mode === 'income'
          ? 'income'
          : 'expense';
        const res = await updateTransactionAction({
          id: editingTransaction.id,
          wallet_id: walletId,
          category_id: txType === 'opening' ? null : effectiveCategoryId || null,
          transaction_type: txType,
          amount: parsedAmount,
          note,
          transaction_date: date,
        });
        if (!res.ok) {
          error(res.error || 'Gagal memperbarui transaksi.');
          return;
        }
        success('Transaksi diperbarui.');
        onClose();
        return;
      }

      if (mode === 'transfer') {
        if (!toWalletId || walletId === toWalletId) {
          error('Pilih dompet tujuan yang berbeda dari dompet asal.');
          return;
        }
        const res = await createTransferAction({
          from_wallet_id: walletId,
          to_wallet_id: toWalletId,
          amount: parsedAmount,
          note,
          transfer_date: date,
        });
        if (!res.ok) {
          error(res.error || 'Gagal mencatat transfer.');
          return;
        }
        success('Transfer antar dompet tercatat.');
        onClose();
        return;
      }

      const res = await createTransactionAction({
        wallet_id: walletId,
        category_id: effectiveCategoryId || null,
        transaction_type: mode,
        amount: parsedAmount,
        note,
        transaction_date: date,
      });

      if (!res.ok) {
        error(res.error || 'Gagal menyimpan transaksi.');
        return;
      }

      success(mode === 'income' ? 'Pemasukan tercatat.' : 'Pengeluaran tercatat.');
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!isEditingOpening && (
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532]">
          <button
            type="button"
            onClick={() => setMode('expense')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
              mode === 'expense'
                ? 'bg-[#C43D4B] text-white shadow-xs'
                : 'text-[#5B5954] dark:text-[#B7B7C2]'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('income')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
              mode === 'income'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-[#5B5954] dark:text-[#B7B7C2]'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Masuk</span>
          </button>
          {!editingTransaction && (
            <button
              type="button"
              onClick={() => setMode('transfer')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
                mode === 'transfer'
                  ? 'bg-[#121212] text-[#C8FF3D] dark:bg-[#C8FF3D] dark:text-[#0B0B0F] shadow-xs'
                  : 'text-[#5B5954] dark:text-[#B7B7C2]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Transfer</span>
            </button>
          )}
        </div>
      )}

      {/* Large Nominal Rupiah Input + 1-Tap Chips */}
      <div className="rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] p-3.5">
        <label
          htmlFor="finance-amount-input"
          className="block text-[11px] font-mono-tech uppercase tracking-wider text-[#5B5954] dark:text-[#8C8C99] font-semibold"
        >
          Nominal (Rupiah)
        </label>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-mono-tech text-lg font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Rp
          </span>
          <input
            id="finance-amount-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            placeholder="0"
            value={amountInput}
            onChange={(e) => setAmountInput(formatPlainThousand(e.target.value))}
            className="w-full bg-transparent font-mono-tech text-2xl sm:text-3xl font-extrabold text-[#121212] dark:text-[#F2F2EE] focus:outline-none tabular-nums"
          />
          {amountInput && (
            <button
              type="button"
              onClick={() => setAmountInput('')}
              className="text-[11px] font-mono-tech text-[#5B5954] hover:text-[#121212] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] px-1.5 py-0.5 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {QUICK_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleAddQuickAmount(preset)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech font-semibold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
            >
              +{preset / 1000}rb
            </button>
          ))}
        </div>
      </div>

      {/* Wallet Selector */}
      {mode === 'transfer' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1.5">Dari Dompet</label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
              >
                {activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatRupiah(w.computed_balance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">Ke Dompet</label>
              <select
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
              >
                <option value="">Pilih tujuan...</option>
                {activeWallets
                  .filter((w) => w.id !== walletId)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatRupiah(w.computed_balance)})
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
            Transfer dicatat atomik dan tidak dihitung sebagai pemasukan atau pengeluaran.
          </p>
        </div>
      ) : (
        <div>
          <span className="block text-xs font-bold mb-1.5">Dompet</span>
          <div className="flex flex-wrap gap-1.5">
            {activeWallets.map((w) => {
              const selected = w.id === walletId;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWalletId(w.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors motion-reduce:transition-none cursor-pointer ${
                    selected
                      ? 'bg-[#121212] text-[#C8FF3D] border-[#121212] dark:bg-[#C8FF3D] dark:text-[#0B0B0F] dark:border-[#C8FF3D] font-bold'
                      : 'bg-white dark:bg-[#14141B] border-[#DCD6C8] dark:border-[#2B2B38] text-[#121212] dark:text-[#F2F2EE]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: w.color }}
                  />
                  <span>{w.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category Pill Grid */}
      {mode !== 'transfer' && !isEditingOpening && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold">Kategori</span>
            <button
              type="button"
              onClick={() => setShowNewCategory((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2B5400] dark:text-[#C8FF3D] hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Kategori Baru</span>
            </button>
          </div>

          {showNewCategory && (
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Nama kategori..."
                maxLength={60}
                className="flex-1 rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-[#F4F1EA] dark:bg-[#0B0B0F] px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#2B5400]"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                isLoading={isPending}
                onClick={handleCreateInlineCategory}
              >
                Tambah
              </Button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
            {visibleCategories.map((cat) => {
              const selected = cat.id === effectiveCategoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border text-left transition-colors motion-reduce:transition-none cursor-pointer ${
                    selected
                      ? 'border-[#2B5400] bg-[#C8FF3D]/35 dark:border-[#C8FF3D] dark:bg-[#C8FF3D]/15 font-bold'
                      : 'border-[#DCD6C8] dark:border-[#2B2B38] bg-white dark:bg-[#14141B]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  {selected && (
                    <Check className="w-3.5 h-3.5 shrink-0 text-[#2B5400] dark:text-[#C8FF3D]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Date & Note */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
        <div className="sm:col-span-2">
          <label htmlFor="finance-date-input" className="block text-xs font-bold mb-1">
            Tanggal
          </label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[#5B5954] dark:text-[#8C8C99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="finance-date-input"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] pl-8 pr-2.5 py-2 text-xs font-mono-tech focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
            />
          </div>
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="finance-note-input" className="block text-xs font-bold mb-1">
            Catatan <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
          </label>
          <input
            id="finance-note-input"
            type="text"
            maxLength={280}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              mode === 'transfer' ? 'Mis. Top up GoPay...' : 'Mis. Makan siang kampus...'
            }
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
          />
        </div>
      </div>

      {/* Submit */}
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          variant="admin-primary"
          size="md"
          isLoading={isPending}
          className="flex-1 sm:flex-none font-bold"
        >
          {editingTransaction
            ? 'Simpan Perubahan'
            : mode === 'transfer'
            ? 'Simpan Transfer'
            : mode === 'income'
            ? 'Simpan Pemasukan'
            : 'Simpan Pengeluaran'}
        </Button>
      </div>
    </form>
  );
}

export function QuickEntrySheet({
  isOpen,
  onClose,
  wallets,
  categories,
  initialMode = 'expense',
  initialDate,
  editingTransaction = null,
}: QuickEntrySheetProps) {
  const activeWallets = useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets]
  );

  const isEditingOpening = editingTransaction?.transaction_type === 'opening';
  const formKey = `${editingTransaction?.id || 'new'}-${initialMode}-${initialDate || 'today'}-${isOpen ? 'open' : 'closed'}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        editingTransaction
          ? isEditingOpening
            ? 'Ubah Saldo Awal Dompet'
            : 'Ubah Transaksi'
          : 'Catat Keuangan'
      }
      maxWidth="md"
    >
      {activeWallets.length === 0 ? (
        <div className="text-center py-6 space-y-3">
          <p className="text-sm font-semibold">Belum ada dompet aktif</p>
          <p className="text-xs text-[#5B5954] dark:text-[#B7B7C2]">
            Tambahkan minimal satu dompet (mis. Tunai, BCA, GoPay) di menu Dompet sebelum mencatat transaksi.
          </p>
          <Button variant="admin-primary" size="sm" onClick={onClose}>
            Mengerti
          </Button>
        </div>
      ) : (
        <QuickEntryFormBody
          key={formKey}
          onClose={onClose}
          activeWallets={activeWallets}
          categories={categories}
          initialMode={initialMode}
          initialDate={initialDate}
          editingTransaction={editingTransaction}
        />
      )}
    </Modal>
  );
}
