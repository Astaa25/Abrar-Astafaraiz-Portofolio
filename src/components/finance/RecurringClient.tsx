'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/feedback/ToastContext';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import {
  createCategoryAction,
  createRecurringAction,
  deleteRecurringAction,
  executeRecurringAction,
  updateRecurringAction,
} from '@/lib/finance/actions';
import {
  formatPlainThousand,
  formatRupiah,
  formatShortDate,
  parseRupiahDigits,
  RECURRING_FREQUENCY_LABELS,
} from '@/lib/finance/format';
import type {
  FinanceCategoryRow,
  FinanceRecurringPageData,
  FinanceRecurringWithMeta,
  FinanceWalletWithBalance,
  RecurringFrequency,
} from '@/types/finance';

const QUICK_RECURRING_TEMPLATES: Array<{
  title: string;
  type: 'expense' | 'income';
  freq: RecurringFrequency;
}> = [
  { title: 'Paket Data & Internet', type: 'expense', freq: 'monthly' },
  { title: 'Sewa Kos / Kontrakan', type: 'expense', freq: 'monthly' },
  { title: 'Listrik & Air', type: 'expense', freq: 'monthly' },
  { title: 'Langganan Cloud / Tools', type: 'expense', freq: 'monthly' },
  { title: 'Gaji / Uang Saku Bulanan', type: 'income', freq: 'monthly' },
];

function RecurringFormBody({
  todayISO,
  activeWallets,
  categories,
  editingItem,
  onClose,
}: {
  todayISO: string;
  activeWallets: FinanceWalletWithBalance[];
  categories: FinanceCategoryRow[];
  editingItem: FinanceRecurringWithMeta | null;
  onClose: () => void;
}) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [txType, setTxType] = useState<'expense' | 'income'>(
    () => editingItem?.transaction_type || 'expense'
  );
  const [title, setTitle] = useState(() => editingItem?.title || '');
  const [amountInput, setAmountInput] = useState(() =>
    editingItem ? formatPlainThousand(editingItem.amount) : ''
  );
  const [frequency, setFrequency] = useState<RecurringFrequency>(
    () => editingItem?.frequency || 'monthly'
  );
  const [nextDueDate, setNextDueDate] = useState(
    () => editingItem?.next_due_date || todayISO
  );
  const [walletId, setWalletId] = useState(
    () => editingItem?.wallet_id || activeWallets[0]?.id || ''
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    () => editingItem?.category_id || ''
  );
  const [note, setNote] = useState(() => editingItem?.note || '');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const visibleCategories = useMemo(
    () => categories.filter((c) => !c.is_archived && c.kind === txType),
    [categories, txType]
  );

  const effectiveCategoryId = useMemo(() => {
    if (visibleCategories.some((c) => c.id === selectedCategoryId)) {
      return selectedCategoryId;
    }
    return visibleCategories[0]?.id || '';
  }, [visibleCategories, selectedCategoryId]);

  const parsedAmount = parseRupiahDigits(amountInput);

  const handleCreateInlineCategory = () => {
    if (!newCategoryName.trim()) return;
    startTransition(async () => {
      const res = await createCategoryAction({
        name: newCategoryName.trim(),
        kind: txType,
        color: txType === 'income' ? '#15803D' : '#0284C7',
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
    if (!title.trim()) {
      error('Nama jadwal wajib diisi.');
      return;
    }
    if (parsedAmount <= 0) {
      error('Nominal wajib lebih dari Rp 0.');
      return;
    }
    if (!walletId) {
      error('Pilih dompet terlebih dahulu.');
      return;
    }

    startTransition(async () => {
      if (editingItem) {
        const res = await updateRecurringAction({
          id: editingItem.id,
          title: title.trim(),
          wallet_id: walletId,
          category_id: effectiveCategoryId || null,
          transaction_type: txType,
          amount: parsedAmount,
          frequency,
          next_due_date: nextDueDate,
          note,
          is_active: editingItem.is_active,
        });
        if (!res.ok) {
          error(res.error || 'Gagal memperbarui jadwal.');
          return;
        }
        success('Jadwal transaksi berulang diperbarui.');
        onClose();
        return;
      }

      const res = await createRecurringAction({
        title: title.trim(),
        wallet_id: walletId,
        category_id: effectiveCategoryId || null,
        transaction_type: txType,
        amount: parsedAmount,
        frequency,
        next_due_date: nextDueDate,
        note,
      });
      if (!res.ok) {
        error(res.error || 'Gagal membuat jadwal berulang.');
        return;
      }
      success('Jadwal transaksi berulang dibuat.');
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!editingItem && (
        <div>
          <span className="block text-[11px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99] mb-1.5">
            Template Cepat (1 Ketuk)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_RECURRING_TEMPLATES.map((tpl) => (
              <button
                key={tpl.title}
                type="button"
                onClick={() => {
                  setTitle(tpl.title);
                  setTxType(tpl.type);
                  setFrequency(tpl.freq);
                }}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#2C2C3A] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
              >
                {tpl.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532]">
        <button
          type="button"
          onClick={() => setTxType('expense')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
            txType === 'expense'
              ? 'bg-[#C43D4B] text-white'
              : 'text-[#5B5954] dark:text-[#B7B7C2]'
          }`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>Tagihan / Keluar</span>
        </button>
        <button
          type="button"
          onClick={() => setTxType('income')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
            txType === 'income'
              ? 'bg-[#15803D] text-white'
              : 'text-[#5B5954] dark:text-[#B7B7C2]'
          }`}
        >
          <ArrowDownLeft className="w-3.5 h-3.5" />
          <span>Rutin Masuk</span>
        </button>
      </div>

      <div>
        <label htmlFor="rec-title-input" className="block text-xs font-bold mb-1">
          Nama Jadwal
        </label>
        <input
          id="rec-title-input"
          type="text"
          required
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Mis. Tagihan WiFi..."
          className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
        />
      </div>

      <div className="rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] p-3.5">
        <label
          htmlFor="rec-amount-input"
          className="block text-[11px] font-mono-tech uppercase tracking-wider text-[#5B5954] dark:text-[#8C8C99] font-semibold"
        >
          Nominal per Siklus
        </label>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-mono-tech text-lg font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Rp
          </span>
          <input
            id="rec-amount-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={amountInput}
            onChange={(e) => setAmountInput(formatPlainThousand(e.target.value))}
            className="w-full bg-transparent font-mono-tech text-2xl font-extrabold text-[#121212] dark:text-[#F2F2EE] focus:outline-none tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="rec-freq-select" className="block text-xs font-bold mb-1">
            Siklus Berulang
          </label>
          <select
            id="rec-freq-select"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-semibold"
          >
            {Object.entries(RECURRING_FREQUENCY_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rec-due-input" className="block text-xs font-bold mb-1">
            Jatuh Tempo Berikutnya
          </label>
          <input
            id="rec-due-input"
            type="date"
            required
            value={nextDueDate}
            onChange={(e) => setNextDueDate(e.target.value)}
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-mono-tech"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="rec-wallet-select" className="block text-xs font-bold mb-1">
            Dompet
          </label>
          <select
            id="rec-wallet-select"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-semibold"
          >
            {activeWallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="rec-cat-select" className="text-xs font-bold">
              Kategori
            </label>
            <button
              type="button"
              onClick={() => setShowNewCategory((prev) => !prev)}
              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Baru</span>
            </button>
          </div>
          {showNewCategory && (
            <div className="flex items-center gap-1.5 mb-1.5">
              <input
                type="text"
                maxLength={60}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Kategori baru..."
                className="flex-1 rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-[#F4F1EA] dark:bg-[#0B0B0F] px-2.5 py-1.5 text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                isLoading={isPending}
                onClick={handleCreateInlineCategory}
              >
                +
              </Button>
            </div>
          )}
          <select
            id="rec-cat-select"
            value={effectiveCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-semibold"
          >
            {visibleCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="rec-note-input" className="block text-xs font-bold mb-1">
          Catatan <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
        </label>
        <input
          id="rec-note-input"
          type="text"
          maxLength={240}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Keterangan tambahan..."
          className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs"
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          variant="admin-primary"
          size="md"
          isLoading={isPending}
          className="font-bold"
        >
          {editingItem ? 'Simpan Perubahan' : 'Buat Jadwal'}
        </Button>
      </div>
    </form>
  );
}

export function RecurringClient({ data }: { data: FinanceRecurringPageData }) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FinanceRecurringWithMeta | null>(null);

  const activeWallets = useMemo(
    () => data.wallets.filter((w) => !w.is_archived),
    [data.wallets]
  );

  const dueItems = data.items.filter((i) => i.is_due);

  const handleExecute = (item: FinanceRecurringWithMeta) => {
    startTransition(async () => {
      const res = await executeRecurringAction({
        id: item.id,
        execution_date: data.todayISO,
      });
      if (!res.ok) {
        error(res.error || 'Gagal mencatat transaksi berulang.');
        return;
      }
      success(`"${item.title}" tercatat & jadwal dimajukan ke siklus berikutnya.`);
    });
  };

  const handleExecuteAllDue = () => {
    if (dueItems.length === 0) return;
    if (!confirm(`Catat seluruh ${dueItems.length} jadwal yang sudah jatuh tempo sekarang?`)) {
      return;
    }
    startTransition(async () => {
      let okCount = 0;
      for (const item of dueItems) {
        const res = await executeRecurringAction({
          id: item.id,
          execution_date: data.todayISO,
        });
        if (res.ok) okCount += 1;
      }
      if (okCount > 0) {
        success(`${okCount} jadwal jatuh tempo berhasil dicatat.`);
      } else {
        error('Gagal mengeksekusi jadwal jatuh tempo.');
      }
    });
  };

  const handleToggleActive = (item: FinanceRecurringWithMeta) => {
    startTransition(async () => {
      const res = await updateRecurringAction({
        id: item.id,
        title: item.title,
        wallet_id: item.wallet_id,
        category_id: item.category_id,
        transaction_type: item.transaction_type,
        amount: item.amount,
        frequency: item.frequency,
        next_due_date: item.next_due_date,
        note: item.note,
        is_active: !item.is_active,
      });
      if (!res.ok) {
        error(res.error || 'Gagal mengubah status jadwal.');
        return;
      }
      success(item.is_active ? 'Jadwal dijeda.' : 'Jadwal diaktifkan kembali.');
    });
  };

  const handleDelete = (item: FinanceRecurringWithMeta) => {
    if (!confirm(`Hapus jadwal berulang "${item.title}"?`)) return;
    startTransition(async () => {
      const res = await deleteRecurringAction({ id: item.id });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus jadwal.');
        return;
      }
      success('Jadwal berulang dihapus.');
    });
  };

  const formKey = `${editingItem?.id || 'new'}-${modalOpen ? 'open' : 'closed'}`;

  return (
    <div className="space-y-5">
      {data.migrationRequired && <MigrationNotice />}
      {!data.migrationRequired && data.advancedMigrationRequired && (
        <MigrationNotice
          title="Tabel Tahap 3 (Transaksi Berulang & Alokasi) Belum Dibuat"
          migrationFile="supabase/migrations/20270101010000_finance_advanced.sql"
          description="di Supabase SQL Editor untuk mengaktifkan jadwal transaksi berulang dan alokasi dana."
        />
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">Transaksi Berulang</h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            Tagihan rutin, langganan, dan pemasukan berkala dengan eksekusi atomik
          </p>
        </div>

        {!data.advancedMigrationRequired && activeWallets.length > 0 && (
          <Button
            variant="admin-primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="font-bold"
          >
            Jadwal Baru
          </Button>
        )}
      </div>

      {/* Due Alert Banner */}
      {dueItems.length > 0 && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/35 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#C43D4B] dark:text-rose-400 shrink-0" />
            <div>
              <p className="text-xs sm:text-sm font-bold">
                {dueItems.length} jadwal sudah jatuh tempo
              </p>
              <p className="text-[11px] text-[#5B5954] dark:text-[#B7B7C2]">
                Catat ke buku transaksi dengan satu ketukan agar saldo dompet langsung terbarui.
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            isLoading={isPending}
            onClick={handleExecuteAllDue}
          >
            Catat Semua ({dueItems.length})
          </Button>
        </div>
      )}

      {/* Monthly Commitment Strip */}
      {data.items.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
            <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99]">
              Estimasi Beban Rutin / Bulan
            </span>
            <p className="font-mono-tech text-sm sm:text-base font-extrabold tabular-nums text-[#C43D4B] dark:text-rose-400 mt-1">
              {formatRupiah(data.estimatedMonthlyExpense)}
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4">
            <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99]">
              Estimasi Pemasukan Rutin / Bulan
            </span>
            <p className="font-mono-tech text-sm sm:text-base font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
              {formatRupiah(data.estimatedMonthlyIncome)}
            </p>
          </div>
        </div>
      )}

      {/* Templates List */}
      {data.items.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-8 text-center space-y-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#C8FF3D] text-[#0B0B0F]">
            <Repeat className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Belum ada jadwal transaksi berulang</p>
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] mt-1 max-w-md mx-auto">
              Simpan tagihan bulanan atau pemasukan berkala agar muncul otomatis di kalender dan pengingat jatuh tempo.
            </p>
          </div>
          {!data.advancedMigrationRequired && activeWallets.length > 0 && (
            <Button
              variant="admin-primary"
              size="sm"
              onClick={() => {
                setEditingItem(null);
                setModalOpen(true);
              }}
            >
              Buat Jadwal Pertama
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.items.map((item) => {
            const isIncome = item.transaction_type === 'income';
            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-white dark:bg-[#14141B] border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                  item.is_due
                    ? 'border-rose-500/50'
                    : 'border-[#DCD6C8] dark:border-[#252532]'
                } ${!item.is_active ? 'opacity-65' : ''}`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold truncate">{item.title}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-[#F4F1EA] dark:bg-[#1C1C26] text-[#5B5954] dark:text-[#B7B7C2]">
                      {RECURRING_FREQUENCY_LABELS[item.frequency]}
                    </span>
                    {!item.is_active ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-[#EAE5D9] dark:bg-[#252532]">
                        Dijeda
                      </span>
                    ) : item.is_due ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-rose-500/15 text-[#C43D4B] dark:text-rose-400">
                        Jatuh Tempo
                      </span>
                    ) : item.days_until_due <= 3 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        {item.days_until_due} hari lagi
                      </span>
                    ) : null}
                  </div>

                  <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] flex items-center gap-2 flex-wrap">
                    <span>{item.category_name}</span>
                    <span>&middot;</span>
                    <span>{item.wallet_name}</span>
                    <span>&middot;</span>
                    <span className="inline-flex items-center gap-1 font-mono-tech">
                      <CalendarClock className="w-3 h-3" />
                      Berikutnya: {formatShortDate(item.next_due_date)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span
                    className={`font-mono-tech text-sm font-extrabold tabular-nums mr-1 ${
                      isIncome
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-[#C43D4B] dark:text-rose-400'
                    }`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatRupiah(item.amount)}
                  </span>

                  {item.is_active && (
                    <Button
                      variant={item.is_due ? 'admin-primary' : 'outline'}
                      size="sm"
                      isLoading={isPending}
                      onClick={() => handleExecute(item)}
                      className="font-bold"
                    >
                      Catat
                    </Button>
                  )}

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleActive(item)}
                    aria-label={item.is_active ? 'Jeda jadwal' : 'Aktifkan jadwal'}
                    title={item.is_active ? 'Jeda jadwal' : 'Aktifkan jadwal'}
                    className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] cursor-pointer"
                  >
                    {item.is_active ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setEditingItem(item);
                      setModalOpen(true);
                    }}
                    aria-label={`Ubah jadwal ${item.title}`}
                    className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(item)}
                    aria-label={`Hapus jadwal ${item.title}`}
                    className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3B1820] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Ubah Jadwal Berulang' : 'Jadwal Berulang Baru'}
        maxWidth="md"
      >
        <RecurringFormBody
          key={formKey}
          todayISO={data.todayISO}
          activeWallets={activeWallets}
          categories={data.categories}
          editingItem={editingItem}
          onClose={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}

