'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  ArrowLeftRight,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/feedback/ToastContext';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import {
  applyAllocationPresetAction,
  createTransferAction,
  deleteAllocationRuleAction,
  upsertAllocationRuleAction,
} from '@/lib/finance/actions';
import {
  formatPlainThousand,
  formatRupiah,
  getJakartaTodayISO,
  parseRupiahDigits,
} from '@/lib/finance/format';
import type {
  FinanceAllocationPageData,
  FinanceAllocationRuleWithAmount,
  FinanceWalletWithBalance,
} from '@/types/finance';

const ALLOC_COLORS = [
  '#2B5400',
  '#15803D',
  '#2563EB',
  '#7C3AED',
  '#0D9488',
  '#D97706',
  '#C43D4B',
  '#121212',
];

function AllocationRuleFormBody({
  activeWallets,
  maxAvailablePct,
  editingRule,
  onClose,
}: {
  activeWallets: FinanceWalletWithBalance[];
  maxAvailablePct: number;
  editingRule: FinanceAllocationRuleWithAmount | null;
  onClose: () => void;
}) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(() => editingRule?.name || '');
  const [percentage, setPercentage] = useState<number>(
    () => editingRule?.percentage || Math.min(20, Math.max(1, maxAvailablePct))
  );
  const [walletId, setWalletId] = useState(() => editingRule?.wallet_id || '');
  const [color, setColor] = useState(() => editingRule?.color || '#2B5400');
  const [note, setNote] = useState(() => editingRule?.note || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      error('Nama pos alokasi wajib diisi.');
      return;
    }
    if (percentage < 1 || percentage > maxAvailablePct) {
      error(`Persentase harus antara 1% hingga ${maxAvailablePct}%.`);
      return;
    }

    startTransition(async () => {
      const res = await upsertAllocationRuleAction({
        ...(editingRule ? { id: editingRule.id } : {}),
        name: name.trim(),
        percentage,
        wallet_id: walletId || null,
        color,
        note,
      });
      if (!res.ok) {
        error(res.error || 'Gagal menyimpan pos alokasi.');
        return;
      }
      success(editingRule ? 'Pos alokasi diperbarui.' : 'Pos alokasi ditambahkan.');
      onClose();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="alloc-name" className="block text-xs font-bold mb-1">
          Nama Pos Alokasi
        </label>
        <input
          id="alloc-name"
          type="text"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Mis. Kebutuhan Pokok, Tabungan, Dana Sosial..."
          className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3.5 py-2.5 text-xs font-semibold"
        />
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <label htmlFor="alloc-pct" className="font-bold">
            Porsi Alokasi (%)
          </label>
          <span className="font-mono-tech text-[#5B5954] dark:text-[#8C8C99]">
            Maks tersedia: {maxAvailablePct}%
          </span>
        </div>
        <div className="flex items-center gap-3">
          <input
            id="alloc-pct"
            type="range"
            min={1}
            max={Math.max(1, maxAvailablePct)}
            value={percentage}
            onChange={(e) => setPercentage(Number(e.target.value))}
            className="flex-1 accent-[#2B5400]"
          />
          <input
            type="number"
            min={1}
            max={Math.max(1, maxAvailablePct)}
            value={percentage}
            onChange={(e) => setPercentage(Number(e.target.value) || 1)}
            className="w-18 rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-[#F4F1EA] dark:bg-[#0B0B0F] px-2.5 py-1.5 text-xs font-mono-tech font-bold text-center"
          />
        </div>
      </div>

      <div>
        <label htmlFor="alloc-wallet" className="block text-xs font-bold mb-1">
          Dompet Tujuan Pos <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
        </label>
        <select
          id="alloc-wallet"
          value={walletId}
          onChange={(e) => setWalletId(e.target.value)}
          className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-semibold"
        >
          <option value="">Tanpa dompet khusus</option>
          {activeWallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} ({formatRupiah(w.computed_balance)})
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="block text-xs font-bold mb-1.5">Warna Pos</span>
        <div className="flex flex-wrap gap-2">
          {ALLOC_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => setColor(hex)}
              aria-label={`Pilih warna ${hex}`}
              className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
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
        <label htmlFor="alloc-note" className="block text-xs font-bold mb-1">
          Catatan <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
        </label>
        <input
          id="alloc-note"
          type="text"
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Rincian peruntukan pos ini..."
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
          Simpan Pos
        </Button>
      </div>
    </form>
  );
}

export function AllocationClient({ data }: { data: FinanceAllocationPageData }) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [basisMode, setBasisMode] = useState<'monthly' | 'custom'>('monthly');
  const [customBasisInput, setCustomBasisInput] = useState(() =>
    data.monthlyIncomeBasis > 0 ? formatPlainThousand(data.monthlyIncomeBasis) : '3.000.000'
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<FinanceAllocationRuleWithAmount | null>(null);

  const [transferRule, setTransferRule] = useState<{
    rule: FinanceAllocationRuleWithAmount;
    amount: number;
  } | null>(null);
  const [sourceWalletId, setSourceWalletId] = useState('');

  const activeWallets = useMemo(
    () => data.wallets.filter((w) => !w.is_archived),
    [data.wallets]
  );

  const activeBasisAmount =
    basisMode === 'monthly'
      ? data.monthlyIncomeBasis
      : parseRupiahDigits(customBasisInput);

  const maxAvailablePct = editingRule
    ? data.unallocatedPercentage + editingRule.percentage
    : data.unallocatedPercentage;

  const handleApplyPreset = (preset: '50-30-20' | '60-20-20') => {
    if (
      data.rules.length > 0 &&
      !confirm(`Ganti pos alokasi saat ini dengan formula preset ${preset}?`)
    ) {
      return;
    }
    startTransition(async () => {
      const res = await applyAllocationPresetAction({ preset });
      if (!res.ok) {
        error(res.error || 'Gagal menerapkan preset alokasi.');
        return;
      }
      success(`Formula alokasi ${preset} diterapkan.`);
    });
  };

  const handleDelete = (rule: FinanceAllocationRuleWithAmount) => {
    if (!confirm(`Hapus pos alokasi "${rule.name}"?`)) return;
    startTransition(async () => {
      const res = await deleteAllocationRuleAction({ id: rule.id });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus pos alokasi.');
        return;
      }
      success('Pos alokasi dihapus.');
    });
  };

  const handleExecuteAllocationTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferRule || !transferRule.rule.wallet_id) return;
    if (!sourceWalletId || sourceWalletId === transferRule.rule.wallet_id) {
      error('Pilih dompet sumber yang berbeda dari dompet tujuan pos.');
      return;
    }
    if (transferRule.amount <= 0) {
      error('Nominal alokasi harus lebih dari Rp 0.');
      return;
    }

    startTransition(async () => {
      const res = await createTransferAction({
        from_wallet_id: sourceWalletId,
        to_wallet_id: transferRule.rule.wallet_id!,
        amount: transferRule.amount,
        transfer_date: getJakartaTodayISO(),
        note: `Alokasi ${transferRule.rule.name} (${transferRule.rule.percentage}%)`,
      });
      if (!res.ok) {
        error(res.error || 'Gagal mengeksekusi transfer alokasi.');
        return;
      }
      success(`Dana ${formatRupiah(transferRule.amount)} dipindahkan ke ${transferRule.rule.wallet_name}.`);
      setTransferRule(null);
    });
  };

  const formKey = `${editingRule?.id || 'new'}-${modalOpen ? 'open' : 'closed'}`;

  return (
    <div className="space-y-5">
      {data.migrationRequired && <MigrationNotice />}
      {!data.migrationRequired && data.advancedMigrationRequired && (
        <MigrationNotice
          title="Tabel Tahap 3 (Alokasi Dana) Belum Dibuat"
          migrationFile="supabase/migrations/20270101010000_finance_advanced.sql"
          description="di Supabase SQL Editor untuk menyimpan aturan persentase alokasi dana."
        />
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">Alokasi Dana</h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            Bagi pemasukan secara otomatis ke pos kebutuhan, gaya hidup, &amp; tabungan
          </p>
        </div>

        {!data.advancedMigrationRequired && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              isLoading={isPending}
              leftIcon={<Sparkles className="w-3.5 h-3.5" />}
              onClick={() => handleApplyPreset('50-30-20')}
            >
              Preset 50/30/20
            </Button>
            {data.unallocatedPercentage > 0 && (
              <Button
                variant="admin-primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => {
                  setEditingRule(null);
                  setModalOpen(true);
                }}
                className="font-bold"
              >
                Tambah Pos
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Basis Calculator Card */}
      <section className="rounded-2xl bg-[#121212] text-[#F2F2EE] dark:bg-[#14141B] border border-[#121212] dark:border-[#252532] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#B7B7C2]">
              Basis Perhitungan Alokasi
            </span>
            <p className="font-mono-tech text-2xl font-extrabold text-[#C8FF3D] tabular-nums mt-1">
              {formatRupiah(activeBasisAmount)}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-white/10">
            <button
              type="button"
              onClick={() => setBasisMode('monthly')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                basisMode === 'monthly'
                  ? 'bg-[#C8FF3D] text-[#0B0B0F]'
                  : 'text-[#B7B7C2]'
              }`}
            >
              Pemasukan {data.currentMonthLabel}
            </button>
            <button
              type="button"
              onClick={() => setBasisMode('custom')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                basisMode === 'custom'
                  ? 'bg-[#C8FF3D] text-[#0B0B0F]'
                  : 'text-[#B7B7C2]'
              }`}
            >
              Simulasi Nominal
            </button>
          </div>
        </div>

        {basisMode === 'custom' && (
          <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 max-w-sm">
            <span className="font-mono-tech text-xs font-bold text-[#B7B7C2]">Rp</span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Nominal simulasi alokasi"
              value={customBasisInput}
              onChange={(e) => setCustomBasisInput(formatPlainThousand(e.target.value))}
              className="w-full bg-transparent font-mono-tech text-sm font-bold text-[#F2F2EE] focus:outline-none tabular-nums"
            />
          </div>
        )}

        {/* Stacked Allocation Progress Bar */}
        {data.rules.length > 0 && (
          <div className="space-y-1.5">
            <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden flex">
              {data.rules.map((r) => (
                <div
                  key={r.id}
                  title={`${r.name}: ${r.percentage}%`}
                  style={{
                    width: `${r.percentage}%`,
                    backgroundColor: r.color,
                  }}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono-tech text-[#B7B7C2]">
              <span>Teralokasi: {data.totalPercentage}%</span>
              <span>Belum dialokasikan: {data.unallocatedPercentage}%</span>
            </div>
          </div>
        )}
      </section>

      {/* Allocation Pos Cards */}
      {data.rules.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-8 text-center space-y-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#C8FF3D] text-[#0B0B0F]">
            <Layers className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Belum ada aturan alokasi dana</p>
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] mt-1 max-w-md mx-auto">
              Gunakan formula populer 50/30/20 atau 60/20/20 dengan satu ketukan, atau rancang persentase pos Anda sendiri.
            </p>
          </div>
          {!data.advancedMigrationRequired && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                variant="admin-primary"
                size="sm"
                isLoading={isPending}
                onClick={() => handleApplyPreset('50-30-20')}
              >
                Gunakan 50 / 30 / 20
              </Button>
              <Button
                variant="outline"
                size="sm"
                isLoading={isPending}
                onClick={() => handleApplyPreset('60-20-20')}
              >
                Gunakan 60 / 20 / 20
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {data.rules.map((rule) => {
            const computedNominal = Math.floor((activeBasisAmount * rule.percentage) / 100);
            const otherWallets = activeWallets.filter((w) => w.id !== rule.wallet_id);

            return (
              <div
                key={rule.id}
                className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: rule.color }}
                      />
                      <h3 className="text-sm font-bold truncate">{rule.name}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-extrabold bg-[#F4F1EA] dark:bg-[#1C1C26]">
                        {rule.percentage}%
                      </span>
                    </div>
                    {rule.note && (
                      <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] mt-1">
                        {rule.note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        setEditingRule(rule);
                        setModalOpen(true);
                      }}
                      aria-label={`Ubah pos ${rule.name}`}
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(rule)}
                      aria-label={`Hapus pos ${rule.name}`}
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EAE5D9] dark:border-[#22222E] flex items-end justify-between gap-2">
                  <div>
                    <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99]">
                      Jatah Alokasi ({rule.percentage}%)
                    </span>
                    <p className="font-mono-tech text-lg font-extrabold tabular-nums mt-0.5">
                      {formatRupiah(computedNominal)}
                    </p>
                    {rule.wallet_name && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#5B5954] dark:text-[#8C8C99] mt-0.5">
                        <Wallet className="w-3 h-3" />
                        Pos: {rule.wallet_name}
                      </span>
                    )}
                  </div>

                  {rule.wallet_id && otherWallets.length > 0 && computedNominal > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<ArrowLeftRight className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setSourceWalletId(otherWallets[0].id);
                        setTransferRule({ rule, amount: computedNominal });
                      }}
                    >
                      Transfer
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Rule Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRule ? 'Ubah Pos Alokasi' : 'Tambah Pos Alokasi'}
        maxWidth="md"
      >
        <AllocationRuleFormBody
          key={formKey}
          activeWallets={activeWallets}
          maxAvailablePct={maxAvailablePct}
          editingRule={editingRule}
          onClose={() => setModalOpen(false)}
        />
      </Modal>

      {/* Quick Execute Transfer to Linked Wallet Modal */}
      <Modal
        isOpen={Boolean(transferRule)}
        onClose={() => setTransferRule(null)}
        title="Pindahkan Dana ke Dompet Pos"
        maxWidth="sm"
      >
        {transferRule && (
          <form onSubmit={handleExecuteAllocationTransfer} className="space-y-4">
            <p className="text-xs text-[#5B5954] dark:text-[#B7B7C2]">
              Pindahkan{' '}
              <strong className="font-mono-tech text-[#121212] dark:text-[#C8FF3D]">
                {formatRupiah(transferRule.amount)}
              </strong>{' '}
              untuk pos <strong>{transferRule.rule.name}</strong> ke dompet{' '}
              <strong>{transferRule.rule.wallet_name}</strong>:
            </p>
            <div>
              <label htmlFor="alloc-src-wallet" className="block text-xs font-bold mb-1">
                Ambil dari Dompet Sumber
              </label>
              <select
                id="alloc-src-wallet"
                value={sourceWalletId}
                onChange={(e) => setSourceWalletId(e.target.value)}
                className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-2 text-xs font-semibold"
              >
                {activeWallets
                  .filter((w) => w.id !== transferRule.rule.wallet_id)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatRupiah(w.computed_balance)})
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTransferRule(null)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="admin-primary"
                size="sm"
                isLoading={isPending}
                className="font-bold"
              >
                Transfer Sekarang
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

