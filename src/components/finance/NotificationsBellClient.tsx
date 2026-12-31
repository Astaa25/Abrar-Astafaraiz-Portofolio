'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { FinanceNotificationItem } from '@/types/finance';

export function NotificationsBellClient({
  items,
}: {
  items: FinanceNotificationItem[];
}) {
  const [open, setOpen] = useState(false);

  const hasDanger = items.some((i) => i.severity === 'danger');
  const hasWarning = items.some((i) => i.severity === 'warning');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Notifikasi keuangan (${items.length})`}
        className="relative p-2 rounded-xl text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#B7B7C2] dark:hover:text-[#C8FF3D] dark:hover:bg-[#1C1C26] transition-colors motion-reduce:transition-none cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {items.length > 0 && (
          <span
            className={`absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-mono-tech font-extrabold flex items-center justify-center ${
              hasDanger
                ? 'bg-[#C43D4B] text-white'
                : hasWarning
                ? 'bg-amber-500 text-[#0B0B0F]'
                : 'bg-emerald-600 text-white'
            }`}
          >
            {items.length > 9 ? '9+' : items.length}
          </span>
        )}
      </button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={`Notifikasi Keuangan (${items.length})`}
        maxWidth="md"
      >
        {items.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <p className="text-sm font-bold">Semua Terkendali</p>
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
              Tidak ada jadwal jatuh tempo, anggaran berlebih, atau peringatan saldo saat ini.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li
                key={item.id}
                className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
                  item.severity === 'danger'
                    ? 'bg-rose-500/10 border-rose-500/30'
                    : item.severity === 'warning'
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-emerald-500/10 border-emerald-500/30'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {item.severity === 'danger' ? (
                    <AlertCircle className="w-4 h-4 text-[#C43D4B] dark:text-rose-400 shrink-0 mt-0.5" />
                  ) : item.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold">{item.title}</p>
                    <p className="text-[11px] text-[#5B5954] dark:text-[#B7B7C2] mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38] hover:border-[#2B5400] dark:hover:border-[#C8FF3D]"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}

