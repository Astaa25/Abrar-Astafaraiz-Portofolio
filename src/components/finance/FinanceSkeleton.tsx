import React from 'react';

export function FinanceSkeleton() {
  return (
    <div className="space-y-5 motion-safe:animate-pulse" aria-busy="true" aria-label="Memuat data keuangan">
      <div className="h-36 rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532]" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="h-24 rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532]" />
        <div className="h-24 rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532]" />
        <div className="col-span-2 sm:col-span-1 h-24 rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532]" />
      </div>
      <div className="h-72 rounded-2xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532]" />
    </div>
  );
}

