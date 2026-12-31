'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import './globals.css';

export default function GlobalErrorPage({
  error,
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  const router = useRouter();
  const digest =
    error && typeof error === 'object' && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : undefined;

  const handleRecover = () => {
    if (typeof retry === 'function') {
      retry();
    } else if (typeof reset === 'function') {
      reset();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push('/');
  };

  return (
    <html lang="id" className="dark">
      <head>
        <title>500 · Gangguan Sistem</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <body className="min-h-screen bg-[#0B0B0F] text-[#F2F2EE] flex items-center justify-center p-6 antialiased">
        <div className="max-w-lg w-full rounded-3xl bg-[#14141B] border border-[#252532] p-7 sm:p-9 text-center space-y-5 shadow-2xl">
          <span className="inline-block px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-wider uppercase bg-[#1C1C26] border border-[#2C2C3A] text-[#B7B7C2]">
            500 · CRITICAL ERROR
          </span>

          <div className="space-y-2">
            <p className="font-mono text-5xl font-extrabold text-[#C8FF3D] leading-none">500</p>
            <h1 className="text-xl sm:text-2xl font-extrabold">Terjadi Gangguan Sistem</h1>
            <p className="text-xs sm:text-sm text-[#B7B7C2] leading-relaxed">
              Aplikasi mengalami kesalahan tak terduga. Silakan kembali ke halaman sebelumnya atau muat ulang halaman.
            </p>
            {digest && (
              <p className="text-[11px] font-mono text-[#8C8C99] pt-1">Ref ID: {digest}</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleGoBack}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#C8FF3D] hover:bg-[#B8F229] text-[#0B0B0F] cursor-pointer"
            >
              &larr; Kembali Sebelumnya
            </button>
            <button
              type="button"
              onClick={handleRecover}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#1C1C26] hover:bg-[#262634] text-[#F2F2EE] border border-[#2C2C3A] cursor-pointer"
            >
              Coba Lagi
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#B7B7C2] hover:text-[#F2F2EE]"
            >
              Ke Beranda
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}

