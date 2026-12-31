'use client';

import React, { useTransition } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Landmark,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/components/feedback/ToastContext';
import { deleteFinanceEntryAction } from '@/lib/finance/actions';
import { formatRupiah, formatShortDate } from '@/lib/finance/format';
import type { FinanceActivityItem } from '@/types/finance';

interface ActivityListProps {
  entries: FinanceActivityItem[];
  emptyMessage?: string;
  onEditTransaction?: (tx: Extract<FinanceActivityItem, { entry_kind: 'transaction' }>) => void;
}

export function ActivityList({
  entries,
  emptyMessage = 'Belum ada transaksi yang tercatat.',
  onEditTransaction,
}: ActivityListProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const handleDelete = (item: FinanceActivityItem) => {
    const label =
      item.entry_kind === 'transfer'
        ? `transfer ${formatRupiah(item.amount)} (${item.from_wallet_name} -> ${item.to_wallet_name})`
        : `transaksi ${item.category_name} sebesar ${formatRupiah(item.amount)}`;

    if (!confirm(`Hapus ${label}? Saldo dompet akan langsung disesuaikan kembali.`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteFinanceEntryAction({
        id: item.id,
        entry_kind: item.entry_kind,
      });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus data.');
        return;
      }
      success('Data dihapus & saldo diperbarui.');
    });
  };

  if (entries.length === 0) {
    return (
      <div className="py-10 px-4 text-center text-xs text-[#5B5954] dark:text-[#8C8C99]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[#EAE5D9] dark:divide-[#22222E]">
      {entries.map((item) => {
        if (item.entry_kind === 'transfer') {
          return (
            <li
              key={`tr-${item.id}`}
              className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F4F1EA]/50 dark:hover:bg-[#1C1C26]/50 transition-colors motion-reduce:transition-none"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#EAE5D9] dark:bg-[#1C1C26] text-[#121212] dark:text-[#C8FF3D] flex items-center justify-center shrink-0">
                  <ArrowLeftRight className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs sm:text-sm font-bold truncate">
                      {item.from_wallet_name} &rarr; {item.to_wallet_name}
                    </p>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-tech font-semibold bg-[#EAE5D9] dark:bg-[#252532] text-[#5B5954] dark:text-[#B7B7C2]">
                      Transfer · Netral
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] truncate mt-0.5">
                    {formatShortDate(item.date)}
                    {item.note ? ` · ${item.note}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-tech text-xs sm:text-sm font-bold tabular-nums text-[#121212] dark:text-[#F2F2EE]">
                  {formatRupiah(item.amount)}
                </span>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(item)}
                  aria-label="Hapus transfer"
                  className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3B1820] transition-colors motion-reduce:transition-none cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          );
        }

        const isIncome = item.transaction_type === 'income';
        const isOpening = item.transaction_type === 'opening';

        return (
          <li
            key={`tx-${item.id}`}
            className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F4F1EA]/50 dark:hover:bg-[#1C1C26]/50 transition-colors motion-reduce:transition-none"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isOpening
                    ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : isIncome
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                }`}
              >
                {isOpening ? (
                  <Landmark className="w-4 h-4" />
                ) : isIncome ? (
                  <ArrowDownLeft className="w-4 h-4" />
                ) : (
                  <ArrowUpRight className="w-4 h-4" />
                )}
              </span>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs sm:text-sm font-bold truncate">{item.category_name}</p>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F4F1EA] dark:bg-[#1C1C26] text-[#5B5954] dark:text-[#B7B7C2]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: item.wallet_color }}
                    />
                    {item.wallet_name}
                  </span>
                </div>
                <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] truncate mt-0.5">
                  {formatShortDate(item.date)}
                  {item.note ? ` · ${item.note}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span
                className={`font-mono-tech text-xs sm:text-sm font-bold tabular-nums ${
                  isOpening
                    ? 'text-sky-700 dark:text-sky-300'
                    : isIncome
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[#C43D4B] dark:text-rose-400'
                }`}
              >
                {isIncome || isOpening ? '+' : '-'}
                {formatRupiah(item.amount)}
              </span>

              {onEditTransaction && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onEditTransaction(item)}
                  aria-label="Ubah transaksi"
                  className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] transition-colors motion-reduce:transition-none cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDelete(item)}
                aria-label="Hapus transaksi"
                className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3B1820] transition-colors motion-reduce:transition-none cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

