import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface MigrationNoticeProps {
  title?: string;
  migrationFile?: string;
  description?: string;
}

export function MigrationNotice({
  title = 'Tabel Keuangan Belum Dibuat di Supabase',
  migrationFile = 'supabase/migrations/20261231010000_finance_mvp.sql',
  description = 'di Supabase SQL Editor untuk mengaktifkan tabel beserta kebijakan RLS.',
}: MigrationNoticeProps) {
  return (
    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5 text-sm text-[#121212] dark:text-[#F2F2EE]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">{title}</p>
          <p className="text-xs text-[#5B5954] dark:text-[#B7B7C2] leading-relaxed">
            Jalankan file migrasi{' '}
            <code className="font-mono-tech px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10">
              {migrationFile}
            </code>{' '}
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
