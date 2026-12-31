'use client';

import React, { useState, useTransition } from 'react';
import {
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/feedback/ToastContext';
import { MigrationNotice } from '@/components/finance/MigrationNotice';
import {
  createWalletAction,
  deleteWalletAction,
  updateWalletAction,
} from '@/lib/finance/actions';
import {
  formatPlainThousand,
  formatRupiah,
  getJakartaTodayISO,
  parseRupiahDigits,
  WALLET_TYPE_LABELS,
} from '@/lib/finance/format';
import type { FinanceWalletWithBalance, WalletType } from '@/types/finance';

const WALLET_COLORS = [
  '#2B5400',
  '#15803D',
  '#0D9488',
  '#2563EB',
  '#7C3AED',
  '#D97706',
  '#C43D4B',
  '#121212',
];

const QUICK_WALLET_SUGGESTIONS: Array<{ name: string; type: WalletType; color: string }> = [
  { name: 'Tunai', type: 'cash', color: '#2B5400' },
  { name: 'BSI', type: 'bank', color: '#0D9488' },
  { name: 'BCA', type: 'bank', color: '#2563EB' },
  { name: 'GoPay', type: 'ewallet', color: '#15803D' },
  { name: 'Dana', type: 'ewallet', color: '#2563EB' },
  { name: 'Tabungan', type: 'savings', color: '#7C3AED' },
];

export function WalletsClient({
  data,
}: {
  data: {
    migrationRequired: boolean;
    totalBalance: number;
    wallets: FinanceWalletWithBalance[];
  };
}) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<FinanceWalletWithBalance | null>(null);

  const [name, setName] = useState('');
  const [walletType, setWalletType] = useState<WalletType>('cash');
  const [color, setColor] = useState('#2B5400');
  const [openingInput, setOpeningInput] = useState('');

  const activeWallets = data.wallets.filter((w) => !w.is_archived);
  const archivedWallets = data.wallets.filter((w) => w.is_archived);

  const openCreateModal = () => {
    setEditingWallet(null);
    setName('');
    setWalletType('cash');
    setColor('#2B5400');
    setOpeningInput('');
    setModalOpen(true);
  };

  const openEditModal = (wallet: FinanceWalletWithBalance) => {
    setEditingWallet(wallet);
    setName(wallet.name);
    setWalletType(wallet.wallet_type);
    setColor(wallet.color);
    setOpeningInput('');
    setModalOpen(true);
  };

  const handleSaveWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      error('Nama dompet wajib diisi.');
      return;
    }

    startTransition(async () => {
      if (editingWallet) {
        const res = await updateWalletAction({
          id: editingWallet.id,
          name: name.trim(),
          wallet_type: walletType,
          color,
        });
        if (!res.ok) {
          error(res.error || 'Gagal memperbarui dompet.');
          return;
        }
        success('Dompet diperbarui.');
        setModalOpen(false);
        return;
      }

      const openingAmount = parseRupiahDigits(openingInput);
      const res = await createWalletAction({
        name: name.trim(),
        wallet_type: walletType,
        color,
        icon: 'Wallet',
        opening_amount: openingAmount,
        opening_date: getJakartaTodayISO(),
      });

      if (!res.ok) {
        error(res.error || 'Gagal membuat dompet.');
        return;
      }

      success('Dompet baru berhasil dibuat.');
      setModalOpen(false);
    });
  };

  const handleToggleArchive = (wallet: FinanceWalletWithBalance) => {
    startTransition(async () => {
      const res = await updateWalletAction({
        id: wallet.id,
        name: wallet.name,
        wallet_type: wallet.wallet_type,
        color: wallet.color,
        is_archived: !wallet.is_archived,
      });
      if (!res.ok) {
        error(res.error || 'Gagal mengubah status arsip dompet.');
        return;
      }
      success(wallet.is_archived ? 'Dompet diaktifkan kembali.' : 'Dompet diarsipkan.');
    });
  };

  const handleDelete = (wallet: FinanceWalletWithBalance) => {
    if (!confirm(`Hapus dompet "${wallet.name}" secara permanen?`)) return;
    startTransition(async () => {
      const res = await deleteWalletAction({ id: wallet.id });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus dompet.');
        return;
      }
      success('Dompet dihapus.');
    });
  };

  return (
    <div className="space-y-5">
      {data.migrationRequired && <MigrationNotice />}

      {/* Header & Total Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold">Dompet &amp; Rekening</h2>
          <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
            Total saldo aktif:{' '}
            <strong className="font-mono-tech text-[#121212] dark:text-[#C8FF3D]">
              {formatRupiah(data.totalBalance)}
            </strong>
          </p>
        </div>

        <Button
          variant="admin-primary"
          size="sm"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          onClick={openCreateModal}
          className="font-bold"
        >
          Tambah Dompet
        </Button>
      </div>

      {/* Active Wallets Grid */}
      {activeWallets.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-8 text-center space-y-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#C8FF3D] text-[#0B0B0F]">
            <Wallet className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-bold">Belum ada dompet aktif</p>
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] mt-1 max-w-md mx-auto">
              Buat dompet untuk uang tunai, rekening bank, atau e-wallet. Saldo tiap dompet selalu dihitung otomatis dari transaksi dan transfer.
            </p>
          </div>
          <Button variant="admin-primary" size="sm" onClick={openCreateModal}>
            Buat Dompet Pertama
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {activeWallets.map((wallet) => (
            <div
              key={wallet.id}
              className="rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: wallet.color }}
                  >
                    <Wallet className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate">{wallet.name}</h3>
                    <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
                      {WALLET_TYPE_LABELS[wallet.wallet_type] || wallet.wallet_type} ·{' '}
                      {wallet.transaction_count} mutasi
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => openEditModal(wallet)}
                    aria-label={`Ubah dompet ${wallet.name}`}
                    className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] transition-colors motion-reduce:transition-none cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleArchive(wallet)}
                    aria-label={`Arsipkan dompet ${wallet.name}`}
                    title="Arsipkan dompet"
                    className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] transition-colors motion-reduce:transition-none cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                  </button>
                  {wallet.transaction_count === 0 && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(wallet)}
                      aria-label={`Hapus dompet ${wallet.name}`}
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3B1820] transition-colors motion-reduce:transition-none cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#EAE5D9] dark:border-[#22222E]">
                <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99]">
                  Saldo Terhitung
                </span>
                <p
                  className={`font-mono-tech text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 ${
                    wallet.computed_balance < 0
                      ? 'text-[#C43D4B] dark:text-rose-400'
                      : 'text-[#121212] dark:text-[#F2F2EE]'
                  }`}
                >
                  {formatRupiah(wallet.computed_balance)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Archived Wallets */}
      {archivedWallets.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h3 className="text-xs font-mono-tech uppercase tracking-wider font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Dompet Diarsipkan ({archivedWallets.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {archivedWallets.map((wallet) => (
              <div
                key={wallet.id}
                className="rounded-2xl bg-white/60 dark:bg-[#14141B]/60 border border-[#DCD6C8] dark:border-[#252532] p-4 flex items-center justify-between gap-3 opacity-80"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{wallet.name}</p>
                  <p className="font-mono-tech text-xs font-semibold text-[#5B5954] dark:text-[#B7B7C2]">
                    {formatRupiah(wallet.computed_balance)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  leftIcon={<ArchiveRestore className="w-3.5 h-3.5" />}
                  onClick={() => handleToggleArchive(wallet)}
                >
                  Aktifkan
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create / Edit Wallet Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingWallet ? 'Ubah Dompet' : 'Tambah Dompet Baru'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveWallet} className="space-y-4">
          {!editingWallet && (
            <div>
              <span className="block text-[11px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99] mb-1.5">
                Template Cepat (1 Ketuk)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_WALLET_SUGGESTIONS.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => {
                      setName(s.name);
                      setWalletType(s.type);
                      setColor(s.color);
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#2C2C3A] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="wallet-name-input" className="block text-xs font-bold mb-1">
              Nama Dompet
            </label>
            <input
              id="wallet-name-input"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mis. Tunai, BCA, GoPay..."
              className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
            />
          </div>

          <div>
            <label htmlFor="wallet-type-select" className="block text-xs font-bold mb-1">
              Jenis Dompet
            </label>
            <select
              id="wallet-type-select"
              value={walletType}
              onChange={(e) => setWalletType(e.target.value as WalletType)}
              className="w-full rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
            >
              {Object.entries(WALLET_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {!editingWallet && (
            <div>
              <label htmlFor="wallet-opening-input" className="block text-xs font-bold mb-1">
                Saldo Awal Saat Ini <span className="font-normal text-[#5B5954] dark:text-[#8C8C99]">(opsional)</span>
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-[#F4F1EA] dark:bg-[#0B0B0F] px-3.5 py-2">
                <span className="font-mono-tech text-xs font-bold text-[#5B5954] dark:text-[#8C8C99]">
                  Rp
                </span>
                <input
                  id="wallet-opening-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={openingInput}
                  onChange={(e) => setOpeningInput(formatPlainThousand(e.target.value))}
                  placeholder="0"
                  className="w-full bg-transparent font-mono-tech text-sm font-bold focus:outline-none tabular-nums"
                />
              </div>
              <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] mt-1">
                Dicatat otomatis sebagai transaksi Saldo Awal (tidak menambah pemasukan bulanan).
              </p>
            </div>
          )}

          <div>
            <span className="block text-xs font-bold mb-1.5">Warna Penanda</span>
            <div className="flex flex-wrap gap-2">
              {WALLET_COLORS.map((hex) => (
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

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="admin-primary"
              size="md"
              isLoading={isPending}
              className="font-bold"
            >
              {editingWallet ? 'Simpan Perubahan' : 'Buat Dompet'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

