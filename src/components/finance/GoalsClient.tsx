'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/feedback/ToastContext';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import {
  createSavingsGoalAction,
  deleteSavingsGoalAction,
  deleteSavingsGoalEntryAction,
  recordSavingsGoalEntryAction,
  updateSavingsGoalAction,
} from '@/lib/finance/actions';
import {
  formatPlainThousand,
  formatRupiah,
  formatShortDate,
  getJakartaTodayISO,
  parseRupiahDigits,
} from '@/lib/finance/format';
import type {
  FinanceGoalsPageData,
  FinanceSavingsGoalWithProgress,
  FinanceWalletWithBalance,
  SavingsEntryDirection,
} from '@/types/finance';

const GOAL_COLORS = [
  '#2B5400',
  '#15803D',
  '#0D9488',
  '#2563EB',
  '#7C3AED',
  '#D97706',
  '#C43D4B',
  '#121212',
];

const QUICK_GOAL_TEMPLATES = [
  { name: 'Dana Darurat', color: '#15803D' },
  { name: 'Laptop / Perangkat', color: '#2563EB' },
  { name: 'Pendidikan & Sertifikasi', color: '#7C3AED' },
  { name: 'Investasi', color: '#2B5400' },
  { name: 'Liburan', color: '#0D9488' },
];

const GOAL_TARGET_PRESETS = [500_000, 1_000_000, 5_000_000, 10_000_000];
const GOAL_ENTRY_PRESETS = [50_000, 100_000, 250_000, 500_000];

function GoalFormBody({
  activeWallets,
  editingGoal,
  onClose,
}: {
  activeWallets: FinanceWalletWithBalance[];
  editingGoal: FinanceSavingsGoalWithProgress | null;
  onClose: () => void;
}) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(() => editingGoal?.name || '');
  const [targetInput, setTargetInput] = useState(() =>
    editingGoal ? formatPlainThousand(editingGoal.target_amount) : ''
  );
  const [targetDate, setTargetDate] = useState(() => editingGoal?.target_date || '');
  const [walletId, setWalletId] = useState(() => editingGoal?.wallet_id || '');
  const [color, setColor] = useState(() => editingGoal?.color || '#2B5400');
  const [note, setNote] = useState(() => editingGoal?.note || '');

  const parsedTarget = parseRupiahDigits(targetInput);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      error('Nama target tabungan wajib diisi.');
      return;
    }
    if (parsedTarget <= 0) {
      error('Nominal target harus lebih dari Rp 0.');
      return;
    }

    startTransition(async () => {
      if (editingGoal) {
        const res = await updateSavingsGoalAction({
          id: editingGoal.id,
          name: name.trim(),
          target_amount: parsedTarget,
          target_date: targetDate || null,
          wallet_id: walletId || null,
          color,
          note,
        });
        if (!res.ok) {
          error(res.error || 'Gagal memperbarui target tabungan.');
          return;
        }
        success('Target tabungan diperbarui.');
        onClose();
        return;
      }

      const res = await createSavingsGoalAction({
        name: name.trim(),
        target_amount: parsedTarget,
        target_date: targetDate || null,
        wallet_id: walletId || null,
        color,
        icon: 'Target',
        note,
      });
      if (!res.ok) {
        error(res.error || 'Gagal membuat target tabungan.');
        return;
      }
      success('Target tabungan baru dibuat.');
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!editingGoal && (
        <div>
          <span className="block text-[11px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99] mb-1.5">
            Template Cepat (1 Ketuk)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_GOAL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.name}
                type="button"
                onClick={() => {
                  setName(tpl.name);
                  setColor(tpl.color);
                }}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#2C2C3A] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="goal-name-input" className="block text-xs font-bold mb-1">
          Nama Target Tabungan
        </label>
        <input
          id="goal-name-input"
          type="text"
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Mis. Dana Darurat 6 Bulan..."
          className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
        />
      </div>

      <div className="rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] p-3.5">
        <label
          htmlFor="goal-target-input"
          className="block text-[11px] font-mono-tech uppercase tracking-wider text-[#5B5954] dark:text-[#8C8C99] font-semibold"
        >
          Target Nominal (Rupiah)
        </label>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-mono-tech text-lg font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Rp
          </span>
          <input
            id="goal-target-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={targetInput}
            onChange={(e) => setTargetInput(formatPlainThousand(e.target.value))}
            className="w-full bg-transparent font-mono-tech text-2xl font-extrabold text-[#121212] dark:text-[#F2F2EE] focus:outline-none tabular-nums"
          />
          {targetInput && (
            <button
              type="button"
              onClick={() => setTargetInput('')}
              className="text-[11px] font-mono-tech text-[#5B5954] hover:text-[#121212] dark:text-[#8C8C99] px-1.5 py-0.5 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {GOAL_TARGET_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setTargetInput(formatPlainThousand(parsedTarget + preset))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech font-semibold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
            >
              +{preset >= 1_000_000 ? `${preset / 1_000_000}jt` : `${preset / 1_000}rb`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="goal-date-input" className="block text-xs font-bold mb-1">
            Tenggat Target <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
          </label>
          <input
            id="goal-date-input"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-mono-tech focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
          />
        </div>

        <div>
          <label htmlFor="goal-wallet-select" className="block text-xs font-bold mb-1">
            Dompet Penampung <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
          </label>
          <select
            id="goal-wallet-select"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
          >
            <option value="">Tanpa dompet khusus</option>
            {activeWallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({formatRupiah(w.computed_balance)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <span className="block text-xs font-bold mb-1.5">Warna Penanda</span>
        <div className="flex flex-wrap gap-2">
          {GOAL_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => setColor(hex)}
              aria-label={`Pilih warna ${hex}`}
              className={`w-7 h-7 rounded-full border-2 transition-transform motion-reduce:transition-none cursor-pointer ${
                color === hex
                  ? 'border-[#121212] dark:border-[#C8FF3D] scale-110'
                  : 'border-transparent'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="goal-note-input" className="block text-xs font-bold mb-1">
          Catatan <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
        </label>
        <input
          id="goal-note-input"
          type="text"
          maxLength={240}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Mis. Sisihkan rutin awal bulan..."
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
          {editingGoal ? 'Simpan Perubahan' : 'Buat Target'}
        </Button>
      </div>
    </form>
  );
}

function GoalEntryFormBody({
  goal,
  initialDirection,
  activeWallets,
  onClose,
}: {
  goal: FinanceSavingsGoalWithProgress;
  initialDirection: SavingsEntryDirection;
  activeWallets: FinanceWalletWithBalance[];
  onClose: () => void;
}) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [direction, setDirection] = useState<SavingsEntryDirection>(initialDirection);
  const [amountInput, setAmountInput] = useState('');
  const [entryDate, setEntryDate] = useState(() => getJakartaTodayISO());
  const [note, setNote] = useState('');

  const canTransferWallets = activeWallets.length >= 2;
  const [alsoTransfer, setAlsoTransfer] = useState(false);

  const defaultOtherWallet =
    activeWallets.find((w) => w.id !== goal.wallet_id)?.id || activeWallets[0]?.id || '';
  const [fromWalletId, setFromWalletId] = useState(() =>
    initialDirection === 'deposit' ? defaultOtherWallet : goal.wallet_id || activeWallets[0]?.id || ''
  );
  const [toWalletId, setToWalletId] = useState(() =>
    initialDirection === 'deposit'
      ? goal.wallet_id || activeWallets[1]?.id || ''
      : defaultOtherWallet
  );

  const parsedAmount = parseRupiahDigits(amountInput);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0) {
      error('Masukkan nominal lebih dari Rp 0.');
      return;
    }
    if (direction === 'withdraw' && parsedAmount > goal.saved_amount) {
      error('Nominal penarikan melebihi saldo tabungan yang terkumpul pada target ini.');
      return;
    }
    if (alsoTransfer && (!fromWalletId || !toWalletId || fromWalletId === toWalletId)) {
      error('Pilih dompet asal dan tujuan yang berbeda untuk transfer sekaligus.');
      return;
    }

    startTransition(async () => {
      const res = await recordSavingsGoalEntryAction({
        goal_id: goal.id,
        direction,
        amount: parsedAmount,
        entry_date: entryDate,
        note,
        from_wallet_id: alsoTransfer ? fromWalletId : null,
        to_wallet_id: alsoTransfer ? toWalletId : null,
      });

      if (!res.ok) {
        error(res.error || 'Gagal mencatat mutasi tabungan.');
        return;
      }

      success(
        direction === 'deposit'
          ? 'Setoran tabungan berhasil dicatat.'
          : 'Penarikan dari target tabungan tercatat.'
      );
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532]">
        <button
          type="button"
          onClick={() => setDirection('deposit')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
            direction === 'deposit'
              ? 'bg-[#15803D] text-white shadow-xs'
              : 'text-[#5B5954] dark:text-[#B7B7C2]'
          }`}
        >
          <ArrowDownLeft className="w-3.5 h-3.5" />
          <span>Setor (+)</span>
        </button>
        <button
          type="button"
          onClick={() => setDirection('withdraw')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
            direction === 'withdraw'
              ? 'bg-[#C43D4B] text-white shadow-xs'
              : 'text-[#5B5954] dark:text-[#B7B7C2]'
          }`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>Tarik (-)</span>
        </button>
      </div>

      <div className="flex items-center justify-between text-xs px-1">
        <span className="text-[#5B5954] dark:text-[#8C8C99]">Terkumpul saat ini:</span>
        <strong className="font-mono-tech tabular-nums">
          {formatRupiah(goal.saved_amount)} / {formatRupiah(goal.target_amount)}
        </strong>
      </div>

      <div className="rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] p-3.5">
        <label
          htmlFor="goal-entry-amount"
          className="block text-[11px] font-mono-tech uppercase tracking-wider text-[#5B5954] dark:text-[#8C8C99] font-semibold"
        >
          Nominal {direction === 'deposit' ? 'Setoran' : 'Penarikan'}
        </label>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="font-mono-tech text-lg font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Rp
          </span>
          <input
            id="goal-entry-amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            placeholder="0"
            value={amountInput}
            onChange={(e) => setAmountInput(formatPlainThousand(e.target.value))}
            className="w-full bg-transparent font-mono-tech text-2xl font-extrabold text-[#121212] dark:text-[#F2F2EE] focus:outline-none tabular-nums"
          />
          {amountInput && (
            <button
              type="button"
              onClick={() => setAmountInput('')}
              className="text-[11px] font-mono-tech text-[#5B5954] hover:text-[#121212] dark:text-[#8C8C99] px-1.5 py-0.5 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {GOAL_ENTRY_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmountInput(formatPlainThousand(parsedAmount + preset))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech font-semibold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
            >
              +{preset / 1_000}rb
            </button>
          ))}
          {direction === 'deposit' && goal.remaining_amount > 0 && (
            <button
              type="button"
              onClick={() => setAmountInput(formatPlainThousand(goal.remaining_amount))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-mono-tech font-bold bg-[#C8FF3D]/40 dark:bg-[#C8FF3D]/15 text-[#121212] dark:text-[#C8FF3D] border border-[#2B5400]/30 dark:border-[#C8FF3D]/40 cursor-pointer"
            >
              Lunasi Sisa
            </button>
          )}
        </div>
      </div>

      {canTransferWallets && (
        <div className="rounded-xl border border-[#DCD6C8] dark:border-[#252532] p-3 space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={alsoTransfer}
              onChange={(e) => setAlsoTransfer(e.target.checked)}
              className="rounded accent-[#2B5400]"
            />
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#2B5400] dark:text-[#C8FF3D]" />
            <span>Pindahkan saldo antar dompet sekaligus (atomik)</span>
          </label>

          {alsoTransfer && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div>
                <span className="block text-[11px] font-semibold mb-1">Dari Dompet</span>
                <select
                  value={fromWalletId}
                  onChange={(e) => setFromWalletId(e.target.value)}
                  className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-2.5 py-2 text-xs font-semibold"
                >
                  {activeWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatRupiah(w.computed_balance)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-[11px] font-semibold mb-1">Ke Dompet</span>
                <select
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="">Pilih tujuan...</option>
                  {activeWallets
                    .filter((w) => w.id !== fromWalletId)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatRupiah(w.computed_balance)})
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
        <div className="sm:col-span-2">
          <label htmlFor="goal-entry-date" className="block text-xs font-bold mb-1">
            Tanggal
          </label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[#5B5954] dark:text-[#8C8C99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="goal-entry-date"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] pl-8 pr-2.5 py-2 text-xs font-mono-tech"
            />
          </div>
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="goal-entry-note" className="block text-xs font-bold mb-1">
            Catatan <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
          </label>
          <input
            id="goal-entry-note"
            type="text"
            maxLength={240}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Mis. Sisihan gaji..."
            className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs"
          />
        </div>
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
          {direction === 'deposit' ? 'Simpan Setoran' : 'Simpan Penarikan'}
        </Button>
      </div>
    </form>
  );
}

export function GoalsClient({ data }: { data: FinanceGoalsPageData }) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinanceSavingsGoalWithProgress | null>(null);

  const [entryModalGoal, setEntryModalGoal] = useState<FinanceSavingsGoalWithProgress | null>(null);
  const [entryDirection, setEntryDirection] = useState<SavingsEntryDirection>('deposit');

  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

  const activeWallets = useMemo(
    () => data.wallets.filter((w) => !w.is_archived),
    [data.wallets]
  );

  const activeGoals = data.goals.filter((g) => !g.is_archived);
  const archivedGoals = data.goals.filter((g) => g.is_archived);

  const overallPct =
    data.totalTargetAmount > 0
      ? Math.min(100, Math.round((data.totalSavedAmount / data.totalTargetAmount) * 100))
      : 0;

  const handleToggleArchive = (goal: FinanceSavingsGoalWithProgress) => {
    startTransition(async () => {
      const res = await updateSavingsGoalAction({
        id: goal.id,
        name: goal.name,
        target_amount: goal.target_amount,
        target_date: goal.target_date,
        wallet_id: goal.wallet_id,
        color: goal.color,
        note: goal.note,
        is_archived: !goal.is_archived,
      });
      if (!res.ok) {
        error(res.error || 'Gagal mengubah status arsip target.');
        return;
      }
      success(goal.is_archived ? 'Target diaktifkan kembali.' : 'Target diarsipkan.');
    });
  };

  const handleDeleteGoal = (goal: FinanceSavingsGoalWithProgress) => {
    if (
      !confirm(
        `Hapus target "${goal.name}" beserta catatan progresnya? (Saldo dompet asli tidak akan berubah).`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await deleteSavingsGoalAction({ id: goal.id });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus target tabungan.');
        return;
      }
      success('Target tabungan dihapus.');
    });
  };

  const handleDeleteGoalEntry = (entryId: string) => {
    if (!confirm('Hapus mutasi tabungan ini dari progres target?')) return;
    startTransition(async () => {
      const res = await deleteSavingsGoalEntryAction({ id: entryId });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus mutasi tabungan.');
        return;
      }
      success('Mutasi tabungan dihapus.');
    });
  };

  const goalFormKey = `${editingGoal?.id || 'new'}-${goalModalOpen ? 'open' : 'closed'}`;
  const entryFormKey = `${entryModalGoal?.id || 'none'}-${entryDirection}-${
    entryModalGoal ? 'open' : 'closed'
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

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">Target Tabungan</h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            Progres dihitung otomatis dari setoran &amp; penarikan tabungan
          </p>
        </div>

        {!data.planningMigrationRequired && (
          <Button
            variant="admin-primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setEditingGoal(null);
              setGoalModalOpen(true);
            }}
            className="font-bold"
          >
            Target Baru
          </Button>
        )}
      </div>

      {/* Overall Summary Card */}
      {activeGoals.length > 0 && (
        <section className="rounded-2xl bg-[#121212] text-[#F2F2EE] dark:bg-[#14141B] border border-[#121212] dark:border-[#252532] p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#B7B7C2]">
                Total Tabungan Terkumpul
              </span>
              <div className="flex items-baseline gap-2 flex-wrap mt-1">
                <span className="font-mono-tech text-2xl font-extrabold text-[#C8FF3D] tabular-nums">
                  {formatRupiah(data.totalSavedAmount)}
                </span>
                <span className="font-mono-tech text-xs text-[#B7B7C2] tabular-nums">
                  / {formatRupiah(data.totalTargetAmount)} ({overallPct}%)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono-tech">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[#F2F2EE]">
                {data.activeGoalsCount} berjalan
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold">
                {data.reachedGoalsCount} tercapai
              </span>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#C8FF3D] transition-all motion-reduce:transition-none"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </section>
      )}

      {/* Active Goals List */}
      {activeGoals.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-8 text-center space-y-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#C8FF3D] text-[#0B0B0F]">
            <Target className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Belum ada target tabungan</p>
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] mt-1 max-w-md mx-auto">
              Buat target seperti Dana Darurat, Laptop Baru, atau Investasi dan pantau progres setorannya secara presisi.
            </p>
          </div>
          {!data.planningMigrationRequired && (
            <Button
              variant="admin-primary"
              size="sm"
              onClick={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
            >
              Buat Target Pertama
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {activeGoals.map((goal) => {
            const isExpanded = expandedGoalId === goal.id;
            return (
              <div
                key={goal.id}
                className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: goal.color }}
                      >
                        <Target className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="text-sm font-bold truncate">{goal.name}</h3>
                          {goal.is_reached && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" />
                              Tercapai
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap text-[11px] text-[#5B5954] dark:text-[#8C8C99] mt-0.5">
                          {goal.wallet_name && (
                            <span className="inline-flex items-center gap-1">
                              <Wallet className="w-3 h-3" />
                              {goal.wallet_name}
                            </span>
                          )}
                          {goal.target_date && (
                            <span>Target {formatShortDate(goal.target_date)}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setEditingGoal(goal);
                          setGoalModalOpen(true);
                        }}
                        aria-label={`Ubah target ${goal.name}`}
                        className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] transition-colors motion-reduce:transition-none cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleArchive(goal)}
                        aria-label={`Arsipkan target ${goal.name}`}
                        title="Arsipkan target"
                        className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] transition-colors motion-reduce:transition-none cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDeleteGoal(goal)}
                        aria-label={`Hapus target ${goal.name}`}
                        className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3B1820] transition-colors motion-reduce:transition-none cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Numbers & Bar */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <span className="font-mono-tech text-base font-extrabold tabular-nums">
                        {formatRupiah(goal.saved_amount)}
                      </span>
                      <span className="font-mono-tech text-xs text-[#5B5954] dark:text-[#8C8C99] tabular-nums">
                        / {formatRupiah(goal.target_amount)} ({goal.progress_pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#EAE5D9] dark:bg-[#252532] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all motion-reduce:transition-none"
                        style={{
                          width: `${goal.progress_pct}%`,
                          backgroundColor: goal.is_reached ? '#15803D' : goal.color,
                        }}
                      />
                    </div>
                  </div>

                  {/* Smart Pace / Remaining Hint */}
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
                    <span>
                      {goal.is_reached
                        ? 'Target terpenuhi!'
                        : `Kurang ${formatRupiah(goal.remaining_amount)}`}
                    </span>
                    {!goal.is_reached &&
                      goal.days_remaining !== null &&
                      goal.suggested_monthly !== null && (
                        <span className="font-mono-tech">
                          {goal.days_remaining > 0
                            ? `${goal.days_remaining} hr · ~${formatRupiah(goal.suggested_monthly)}/bln`
                            : 'Tenggat tiba'}
                        </span>
                      )}
                  </div>
                </div>

                {/* Action Row & History Toggle */}
                <div className="pt-3 border-t border-[#EAE5D9] dark:border-[#22222E] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="admin-primary"
                        size="sm"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setEntryModalGoal(goal);
                          setEntryDirection('deposit');
                        }}
                        className="font-bold"
                      >
                        Setor
                      </Button>
                      {goal.saved_amount > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEntryModalGoal(goal);
                            setEntryDirection('withdraw');
                          }}
                        >
                          Tarik
                        </Button>
                      )}
                    </div>

                    {goal.recent_entries.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGoalId(isExpanded ? null : goal.id)
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B5954] hover:text-[#121212] dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE] cursor-pointer"
                      >
                        <span>Riwayat ({goal.recent_entries.length})</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {isExpanded && goal.recent_entries.length > 0 && (
                    <ul className="rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] divide-y divide-[#DCD6C8]/60 dark:divide-[#252532] px-3 py-1">
                      {goal.recent_entries.map((entry) => {
                        const isDep = entry.direction === 'deposit';
                        return (
                          <li
                            key={entry.id}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold">
                                {isDep ? 'Setoran' : 'Penarikan'}
                              </span>
                              <span className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] ml-1.5">
                                {formatShortDate(entry.entry_date)}
                                {entry.note ? ` · ${entry.note}` : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`font-mono-tech font-bold tabular-nums ${
                                  isDep
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-[#C43D4B] dark:text-rose-400'
                                }`}
                              >
                                {isDep ? '+' : '-'}
                                {formatRupiah(entry.amount)}
                              </span>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleDeleteGoalEntry(entry.id)}
                                aria-label="Hapus mutasi tabungan"
                                className="p-1 rounded text-[#5B5954] hover:text-[#C43D4B] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Archived Goals */}
      {archivedGoals.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h3 className="text-xs font-mono-tech uppercase tracking-wider font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Target Diarsipkan ({archivedGoals.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {archivedGoals.map((goal) => (
              <div
                key={goal.id}
                className="rounded-2xl bg-white/60 dark:bg-[#14141B]/60 border border-[#DCD6C8] dark:border-[#252532] p-4 flex items-center justify-between gap-3 opacity-80"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{goal.name}</p>
                  <p className="font-mono-tech text-xs text-[#5B5954] dark:text-[#B7B7C2]">
                    {formatRupiah(goal.saved_amount)} / {formatRupiah(goal.target_amount)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  leftIcon={<ArchiveRestore className="w-3.5 h-3.5" />}
                  onClick={() => handleToggleArchive(goal)}
                >
                  Aktifkan
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Ubah Target Tabungan' : 'Target Tabungan Baru'}
        maxWidth="md"
      >
        <GoalFormBody
          key={goalFormKey}
          activeWallets={activeWallets}
          editingGoal={editingGoal}
          onClose={() => setGoalModalOpen(false)}
        />
      </Modal>

      {/* Deposit / Withdraw Modal */}
      <Modal
        isOpen={Boolean(entryModalGoal)}
        onClose={() => setEntryModalGoal(null)}
        title={entryModalGoal ? `Mutasi Tabungan · ${entryModalGoal.name}` : 'Mutasi Tabungan'}
        maxWidth="md"
      >
        {entryModalGoal && (
          <GoalEntryFormBody
            key={entryFormKey}
            goal={entryModalGoal}
            initialDirection={entryDirection}
            activeWallets={activeWallets}
            onClose={() => setEntryModalGoal(null)}
          />
        )}
      </Modal>
    </div>
  );
}

