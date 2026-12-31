'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Pencil,
  PieChart,
  Plus,
  Tags,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/feedback/ToastContext';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import {
  CATEGORY_COLORS,
  CategoryManagerModal,
} from '@/components/finance/CategoryManagerModal';
import {
  copyPreviousMonthBudgetsAction,
  createCategoryAction,
  deleteBudgetAction,
  upsertBudgetAction,
} from '@/lib/finance/actions';
import {
  formatMonthLabel,
  formatPlainThousand,
  formatRupiah,
  getCurrentJakartaMonthKey,
  parseRupiahDigits,
} from '@/lib/finance/format';
import type {
  FinanceBudgetsPageData,
  FinanceBudgetWithProgress,
  FinanceCategoryRow,
} from '@/types/finance';

const QUICK_BUDGET_PRESETS = [150_000, 300_000, 500_000, 1_000_000, 2_000_000];
const THRESHOLD_OPTIONS = [70, 80, 90, 100];

function BudgetFormBody({
  periodMonth,
  periodMonthLabel,
  expenseCategories,
  existingBudgets,
  initialCategoryId,
  editingBudget,
  onClose,
}: {
  periodMonth: string;
  periodMonthLabel: string;
  expenseCategories: FinanceCategoryRow[];
  existingBudgets: FinanceBudgetWithProgress[];
  initialCategoryId: string;
  editingBudget: FinanceBudgetWithProgress | null;
  onClose: () => void;
}) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const budgetByCatMap = useMemo(
    () => new Map(existingBudgets.map((b) => [b.category_id, b])),
    [existingBudgets]
  );

  const unbudgeted = useMemo(
    () => expenseCategories.filter((c) => !budgetByCatMap.has(c.id)),
    [expenseCategories, budgetByCatMap]
  );

  const alreadyBudgeted = useMemo(
    () => expenseCategories.filter((c) => budgetByCatMap.has(c.id)),
    [expenseCategories, budgetByCatMap]
  );

  const [categoryId, setCategoryId] = useState(
    () =>
      editingBudget?.category_id ||
      initialCategoryId ||
      unbudgeted[0]?.id ||
      expenseCategories[0]?.id ||
      ''
  );

  const initialMatchedBudget =
    editingBudget || (categoryId ? budgetByCatMap.get(categoryId) ?? null : null);

  const [limitInput, setLimitInput] = useState(() =>
    initialMatchedBudget ? formatPlainThousand(initialMatchedBudget.limit_amount) : ''
  );
  const [thresholdPct, setThresholdPct] = useState<number>(
    () => initialMatchedBudget?.alert_threshold_pct ?? 80
  );
  const [note, setNote] = useState(() => initialMatchedBudget?.note || '');

  // Inline create new category inside Budget form
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#0284C7');

  const selectedExistingBudget = !editingBudget ? budgetByCatMap.get(categoryId) : null;
  const parsedLimit = parseRupiahDigits(limitInput);

  const handleCategoryChange = (nextCatId: string) => {
    setCategoryId(nextCatId);
    const existing = budgetByCatMap.get(nextCatId);
    if (existing) {
      setLimitInput(formatPlainThousand(existing.limit_amount));
      setThresholdPct(existing.alert_threshold_pct);
      setNote(existing.note || '');
    }
  };

  const handleCreateInlineCategory = () => {
    if (!newCatName.trim()) {
      error('Masukkan nama kategori baru.');
      return;
    }
    startTransition(async () => {
      const res = await createCategoryAction({
        name: newCatName.trim(),
        kind: 'expense',
        color: newCatColor,
        icon: 'Tag',
      });
      if (!res.ok) {
        error(res.error || 'Gagal membuat kategori.');
        return;
      }
      if (res.data?.id) {
        setCategoryId(res.data.id);
        setLimitInput('');
      }
      setNewCatName('');
      setShowNewCat(false);
      success('Kategori baru dibuat & siap dianggarkan.');
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      error('Pilih atau buat kategori pengeluaran terlebih dahulu.');
      return;
    }
    if (parsedLimit <= 0) {
      error('Batas anggaran harus lebih dari Rp 0.');
      return;
    }

    startTransition(async () => {
      const res = await upsertBudgetAction({
        category_id: categoryId,
        period_month: periodMonth,
        limit_amount: parsedLimit,
        alert_threshold_pct: thresholdPct,
        note,
      });
      if (!res.ok) {
        error(res.error || 'Gagal menyimpan anggaran.');
        return;
      }
      success(
        editingBudget || selectedExistingBudget
          ? 'Batas anggaran kategori diperbarui.'
          : 'Anggaran kategori disimpan.'
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
        Periode anggaran:{' '}
        <strong className="text-[#121212] dark:text-[#F2F2EE]">{periodMonthLabel}</strong>{' '}
        <span className="text-[11px]">(1 anggaran bulanan per kategori)</span>
      </p>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="budget-category-select" className="text-xs font-bold">
            Kategori Pengeluaran
          </label>
          {!editingBudget && (
            <button
              type="button"
              onClick={() => setShowNewCat((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Tambah Kategori Baru</span>
            </button>
          )}
        </div>

        {showNewCat && !editingBudget && (
          <div className="rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] p-3 mb-2.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={60}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nama kategori baru (mis. Laundry, Kos)..."
                className="flex-1 rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-1.5 text-xs font-semibold"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                isLoading={isPending}
                onClick={handleCreateInlineCategory}
              >
                Simpan Kategori
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewCatColor(hex)}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                    newCatColor === hex
                      ? 'border-[#121212] dark:border-[#C8FF3D] scale-110'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        )}

        <select
          id="budget-category-select"
          disabled={Boolean(editingBudget)}
          value={categoryId}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D] disabled:opacity-70"
        >
          {editingBudget ? (
            <option value={editingBudget.category_id}>{editingBudget.category_name}</option>
          ) : (
            <>
              {unbudgeted.length > 0 && (
                <optgroup label="Belum Dianggarkan Bulan Ini">
                  {unbudgeted.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {alreadyBudgeted.length > 0 && (
                <optgroup label="Sudah Dianggarkan (Pilih untuk Ubah Batas)">
                  {alreadyBudgeted.map((cat) => {
                    const b = budgetByCatMap.get(cat.id);
                    return (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} ({formatRupiah(b?.limit_amount || 0)})
                      </option>
                    );
                  })}
                </optgroup>
              )}
            </>
          )}
        </select>

        {selectedExistingBudget && (
          <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1.5 font-medium">
            Kategori ini sudah punya anggaran {formatRupiah(selectedExistingBudget.limit_amount)} bulan ini — menyimpan akan memperbarui nominal batasnya.
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] p-3.5">
        <label
          htmlFor="budget-limit-input"
          className="block text-[11px] font-mono-tech uppercase tracking-wider text-[#5B5954] dark:text-[#8C8C99] font-semibold"
        >
          Batas Anggaran Bulanan
        </label>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-mono-tech text-lg font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Rp
          </span>
          <input
            id="budget-limit-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            placeholder="0"
            value={limitInput}
            onChange={(e) => setLimitInput(formatPlainThousand(e.target.value))}
            className="w-full bg-transparent font-mono-tech text-2xl font-extrabold text-[#121212] dark:text-[#F2F2EE] focus:outline-none tabular-nums"
          />
          {limitInput && (
            <button
              type="button"
              onClick={() => setLimitInput('')}
              className="text-[11px] font-mono-tech text-[#5B5954] hover:text-[#121212] dark:text-[#8C8C99] px-1.5 py-0.5 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {QUICK_BUDGET_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setLimitInput(formatPlainThousand(parsedLimit + preset))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech font-semibold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
            >
              +{preset >= 1_000_000 ? `${preset / 1_000_000}jt` : `${preset / 1_000}rb`}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="block text-xs font-bold mb-1.5">Ambang Peringatan</span>
        <div className="grid grid-cols-4 gap-1.5">
          {THRESHOLD_OPTIONS.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => setThresholdPct(pct)}
              className={`py-2 rounded-xl text-xs font-mono-tech font-bold border transition-colors motion-reduce:transition-none cursor-pointer ${
                thresholdPct === pct
                  ? 'bg-[#121212] text-[#C8FF3D] border-[#121212] dark:bg-[#C8FF3D] dark:text-[#0B0B0F] dark:border-[#C8FF3D]'
                  : 'bg-white dark:bg-[#14141B] border-[#DCD6C8] dark:border-[#2B2B38] text-[#5B5954] dark:text-[#B7B7C2]'
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="budget-note-input" className="block text-xs font-bold mb-1">
          Catatan <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
        </label>
        <input
          id="budget-note-input"
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Mis. Maksimal ngopi 2x seminggu..."
          className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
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
          {editingBudget || selectedExistingBudget ? 'Perbarui Anggaran' : 'Simpan Anggaran'}
        </Button>
      </div>
    </form>
  );
}

export function BudgetsClient({ data }: { data: FinanceBudgetsPageData }) {
  const router = useRouter();
  const pathname = usePathname();
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [modalOpen, setModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<FinanceBudgetWithProgress | null>(null);
  const [preselectedCategoryId, setPreselectedCategoryId] = useState('');

  const unbudgetedCategories = useMemo(() => {
    const budgetedIds = new Set(data.budgets.map((b) => b.category_id));
    return data.expenseCategories.filter((c) => !budgetedIds.has(c.id));
  }, [data.budgets, data.expenseCategories]);

  const overallPct =
    data.totalBudgetLimit > 0
      ? Math.round((data.totalBudgetSpent / data.totalBudgetLimit) * 100)
      : 0;
  const overallRemaining = data.totalBudgetLimit - data.totalBudgetSpent;

  const handleMonthChange = (nextMonth: string) => {
    const m = nextMonth || getCurrentJakartaMonthKey();
    startTransition(() => {
      router.replace(`${pathname}?month=${encodeURIComponent(m)}`);
    });
  };

  const openCreateModal = (categoryId?: string) => {
    setEditingBudget(null);
    setPreselectedCategoryId(
      categoryId || unbudgetedCategories[0]?.id || data.expenseCategories[0]?.id || ''
    );
    setModalOpen(true);
  };

  const openEditModal = (budget: FinanceBudgetWithProgress) => {
    setEditingBudget(budget);
    setPreselectedCategoryId(budget.category_id);
    setModalOpen(true);
  };

  const handleDelete = (budget: FinanceBudgetWithProgress) => {
    if (!confirm(`Hapus anggaran "${budget.category_name}" untuk ${data.selectedMonthLabel}?`)) {
      return;
    }
    startTransition(async () => {
      const res = await deleteBudgetAction({ id: budget.id });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus anggaran.');
        return;
      }
      success('Anggaran dihapus.');
    });
  };

  const handleCopyPreviousMonth = () => {
    startTransition(async () => {
      const res = await copyPreviousMonthBudgetsAction({
        target_month: data.selectedMonth,
      });
      if (!res.ok) {
        error(res.error || 'Gagal menyalin anggaran bulan lalu.');
        return;
      }
      success(`${res.data?.copiedCount ?? 0} anggaran disalin dari ${formatMonthLabel(data.previousMonth)}.`);
    });
  };

  const formKey = `${editingBudget?.id || preselectedCategoryId || 'new'}-${data.selectedMonth}-${
    modalOpen ? 'open' : 'closed'
  }`;

  return (
    <div className="space-y-5">
      {data.migrationRequired && <MigrationNotice />}
      {!data.migrationRequired && data.planningMigrationRequired && (
        <MigrationNotice
          title="Tabel Perencanaan (Tahap 2) Belum Dibuat di Supabase"
          migrationFile="supabase/migrations/20270101000000_finance_planning.sql"
          description="di Supabase SQL Editor untuk mengaktifkan anggaran per kategori dan target tabungan."
        />
      )}

      {/* Header & Month Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">Anggaran Kategori</h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            1 anggaran bulanan per kategori · bebas tambah &amp; sesuaikan kategori · {data.selectedMonthLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            aria-label="Pilih bulan anggaran"
            value={data.selectedMonth}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-1.5 text-xs font-mono-tech font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
          />

          {!data.migrationRequired && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Tags className="w-3.5 h-3.5" />}
              onClick={() => setCategoryModalOpen(true)}
            >
              Kelola Kategori
            </Button>
          )}

          {data.hasPreviousMonthBudgets && unbudgetedCategories.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              isLoading={isPending}
              leftIcon={<Copy className="w-3.5 h-3.5" />}
              onClick={handleCopyPreviousMonth}
            >
              Salin Bulan Lalu
            </Button>
          )}

          {!data.planningMigrationRequired && (
            <Button
              variant="admin-primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => openCreateModal()}
              className="font-bold"
            >
              Atur Anggaran
            </Button>
          )}
        </div>
      </div>

      {/* Summary Banner */}
      {data.budgets.length > 0 && (
        <section className="rounded-2xl bg-[#121212] text-[#F2F2EE] dark:bg-[#14141B] border border-[#121212] dark:border-[#252532] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#B7B7C2]">
                Total Terpakai vs Anggaran ({data.budgets.length} Kategori)
              </span>
              <div className="flex items-baseline gap-2 flex-wrap mt-1">
                <span className="font-mono-tech text-2xl font-extrabold text-[#C8FF3D] tabular-nums">
                  {formatRupiah(data.totalBudgetSpent)}
                </span>
                <span className="font-mono-tech text-xs text-[#B7B7C2] tabular-nums">
                  / {formatRupiah(data.totalBudgetLimit)} ({overallPct}%)
                </span>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span className="block text-[10px] font-mono-tech uppercase text-[#B7B7C2]">
                {overallRemaining >= 0 ? 'Sisa Anggaran' : 'Melebihi Total'}
              </span>
              <span
                className={`font-mono-tech text-sm sm:text-base font-bold tabular-nums ${
                  overallRemaining >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatRupiah(Math.abs(overallRemaining))}
              </span>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all motion-reduce:transition-none ${
                overallRemaining < 0
                  ? 'bg-[#C43D4B]'
                  : overallPct >= 80
                  ? 'bg-amber-400'
                  : 'bg-[#C8FF3D]'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, overallPct))}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#B7B7C2]">
            <div className="flex flex-wrap items-center gap-3">
              {data.overBudgetCount > 0 && (
                <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {data.overBudgetCount} kategori over budget
                </span>
              )}
              {data.warningBudgetCount > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {data.warningBudgetCount} mendekati batas
                </span>
              )}
              {data.overBudgetCount === 0 && data.warningBudgetCount === 0 && (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Seluruh kategori masih aman
                </span>
              )}
            </div>

            {data.unbudgetedSpent > 0 && (
              <span>
                Pengeluaran kategori tanpa anggaran:{' '}
                <strong className="font-mono-tech text-[#F2F2EE]">
                  {formatRupiah(data.unbudgetedSpent)}
                </strong>
              </span>
            )}
          </div>
        </section>
      )}

      {/* 1-Tap Quick Chips for Unbudgeted Categories + Add Custom Category Chip */}
      {!data.planningMigrationRequired && (
        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-mono-tech uppercase tracking-wider text-[#5B5954] dark:text-[#8C8C99]">
              {unbudgetedCategories.length > 0
                ? 'Pasang Cepat (1 Ketuk) · Kategori Belum Dianggarkan'
                : 'Semua kategori aktif sudah dianggarkan bulan ini'}
            </span>
            <button
              type="button"
              onClick={() => setCategoryModalOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2B5400] dark:text-[#C8FF3D] hover:underline cursor-pointer shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Tambah Kategori</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {unbudgetedCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => openCreateModal(cat.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#2C2C3A] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
                <Plus className="w-3 h-3 text-[#5B5954] dark:text-[#8C8C99]" />
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCategoryModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-dashed border-[#2B5400]/50 dark:border-[#C8FF3D]/50 text-[#2B5400] dark:text-[#C8FF3D] hover:bg-[#C8FF3D]/15 transition-colors motion-reduce:transition-none cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Kategori Kustom Baru</span>
            </button>
          </div>
        </div>
      )}

      {/* Category Budget Cards */}
      {data.budgets.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-8 text-center space-y-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#C8FF3D] text-[#0B0B0F]">
            <PieChart className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Belum ada anggaran di {data.selectedMonthLabel}</p>
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] mt-1 max-w-md mx-auto">
              Tetapkan batas pengeluaran per kategori (termasuk Laundry, Jajan / Ngopi, atau kategori buatan sendiri) agar pemakaian bulanan terpantau otomatis.
            </p>
          </div>
          {!data.planningMigrationRequired && (
            <div className="flex flex-wrap justify-center gap-2">
              {data.hasPreviousMonthBudgets && (
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={isPending}
                  leftIcon={<Copy className="w-3.5 h-3.5" />}
                  onClick={handleCopyPreviousMonth}
                >
                  Salin dari {formatMonthLabel(data.previousMonth)}
                </Button>
              )}
              <Button variant="admin-primary" size="sm" onClick={() => openCreateModal()}>
                Buat Anggaran Pertama
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {data.budgets.map((b) => {
            const barWidth = Math.min(100, Math.max(0, b.usage_pct));
            const isOver = b.status === 'over';
            const isWarning = b.status === 'warning';

            return (
              <div
                key={b.id}
                className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: b.category_color }}
                      />
                      <h3 className="text-sm font-bold truncate">{b.category_name}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold ${
                          isOver
                            ? 'bg-rose-500/15 text-[#C43D4B] dark:text-rose-400'
                            : isWarning
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {b.usage_pct}% · {isOver ? 'Over' : isWarning ? 'Waspada' : 'Aman'}
                      </span>
                    </div>
                    {b.note && (
                      <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] truncate mt-0.5">
                        {b.note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEditModal(b)}
                      aria-label={`Ubah anggaran ${b.category_name}`}
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] transition-colors motion-reduce:transition-none cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(b)}
                      aria-label={`Hapus anggaran ${b.category_name}`}
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3B1820] transition-colors motion-reduce:transition-none cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                    <span className="font-mono-tech font-extrabold tabular-nums">
                      {formatRupiah(b.spent_amount)}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#5B5954] dark:text-[#8C8C99] tabular-nums">
                      dari {formatRupiah(b.limit_amount)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EAE5D9] dark:bg-[#252532] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all motion-reduce:transition-none ${
                        isOver
                          ? 'bg-[#C43D4B]'
                          : isWarning
                          ? 'bg-amber-500'
                          : 'bg-[#2B5400] dark:bg-[#C8FF3D]'
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#5B5954] dark:text-[#8C8C99]">
                    Peringatan di {b.alert_threshold_pct}%
                  </span>
                  <span
                    className={`font-mono-tech font-bold tabular-nums ${
                      b.remaining_amount < 0
                        ? 'text-[#C43D4B] dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {b.remaining_amount >= 0
                      ? `Sisa ${formatRupiah(b.remaining_amount)}`
                      : `Lebih ${formatRupiah(Math.abs(b.remaining_amount))}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingBudget
            ? `Ubah Anggaran · ${editingBudget.category_name}`
            : 'Atur Anggaran Kategori'
        }
        maxWidth="md"
      >
        <BudgetFormBody
          key={formKey}
          periodMonth={data.selectedMonth}
          periodMonthLabel={data.selectedMonthLabel}
          expenseCategories={data.expenseCategories}
          existingBudgets={data.budgets}
          initialCategoryId={preselectedCategoryId}
          editingBudget={editingBudget}
          onClose={() => setModalOpen(false)}
        />
      </Modal>

      <CategoryManagerModal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        categories={data.allCategories}
        initialKind="expense"
      />
    </div>
  );
}
