'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Compass,
  Home,
  Lock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

export type ErrorCodeType = 401 | 403 | 404 | 500;

interface ErrorStatePageProps {
  code: ErrorCodeType;
  title?: string;
  description?: string;
  digest?: string;
  fallbackHref?: string;
  fallbackLabel?: string;
  compact?: boolean;
  onRetry?: () => void;
}

const DEFAULT_COPY: Record<
  ErrorCodeType,
  {
    badge: string;
    title: string;
    description: string;
  }
> = {
  401: {
    badge: '401 · UNAUTHORIZED',
    title: 'Sesi Autentikasi Diperlukan',
    description:
      'Anda belum masuk atau sesi login Anda telah berakhir. Silakan kembali ke halaman sebelumnya atau menuju beranda.',
  },
  403: {
    badge: '403 · FORBIDDEN',
    title: 'Akses Halaman Dibatasi',
    description:
      'Akun Anda tidak memiliki izin untuk membuka sumber daya ini. Silakan kembali ke halaman sebelumnya.',
  },
  404: {
    badge: '404 · NOT FOUND',
    title: 'Halaman Tidak Ditemukan',
    description:
      'Tautan yang Anda tuju tidak tersedia, telah dipindahkan, atau alamat URL kurang tepat.',
  },
  500: {
    badge: '500 · SERVER ERROR',
    title: 'Terjadi Gangguan pada Halaman',
    description:
      'Sistem mengalami kendala tak terduga saat memuat halaman ini. Anda dapat mencoba memuat ulang atau kembali ke halaman sebelumnya.',
  },
};

export function ErrorStatePage({
  code,
  title,
  description,
  digest,
  fallbackHref = '/',
  fallbackLabel = 'Ke Beranda',
  compact = false,
  onRetry,
}: ErrorStatePageProps) {
  const router = useRouter();
  const copy = DEFAULT_COPY[code];

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fallbackHref);
  };

  const Icon =
    code === 401
      ? Lock
      : code === 403
      ? ShieldAlert
      : code === 404
      ? Compass
      : AlertTriangle;

  return (
    <div
      className={`${
        compact
          ? 'min-h-[65vh] rounded-2xl border border-[#DCD6C8] dark:border-[#252532]'
          : 'min-h-screen'
      } w-full bg-[#F4F1EA] dark:bg-[#0B0B0F] text-[#121212] dark:text-[#F2F2EE] flex items-center justify-center p-5 sm:p-8 relative overflow-hidden`}
    >
      {/* Subtle Ambient Grid & Accent Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 35%, rgba(200, 255, 61, 0.16), transparent 58%)',
        }}
      />

      <div className="relative z-10 max-w-lg w-full rounded-3xl bg-white/95 dark:bg-[#14141B]/95 backdrop-blur-md border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-9 shadow-xl text-center space-y-6">
        {/* Icon + Status Badge */}
        <div className="flex flex-col items-center gap-3">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${
              code === 500 || code === 403
                ? 'bg-rose-500/10 border-rose-500/30 text-[#C43D4B] dark:text-rose-400'
                : code === 401
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                : 'bg-[#C8FF3D]/25 dark:bg-[#C8FF3D]/15 border-[#2B5400]/25 dark:border-[#C8FF3D]/30 text-[#2B5400] dark:text-[#C8FF3D]'
            }`}
          >
            <Icon className="w-7 h-7" />
          </div>

          <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-mono-tech font-bold tracking-wider uppercase bg-[#F4F1EA] dark:bg-[#1C1C26] border border-[#DCD6C8] dark:border-[#2C2C3A] text-[#5B5954] dark:text-[#B7B7C2]">
            {copy.badge}
          </span>
        </div>

        {/* Large Code + Copy */}
        <div className="space-y-2">
          <p className="font-mono-tech text-5xl sm:text-6xl font-extrabold tracking-tight text-[#121212] dark:text-[#C8FF3D] leading-none">
            {code}
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight pt-1">
            {title || copy.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#5B5954] dark:text-[#B7B7C2] leading-relaxed max-w-md mx-auto">
            {description || copy.description}
          </p>
          {digest && (
            <p className="pt-1 font-mono-tech text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
              Ref ID: <span className="select-all">{digest}</span>
            </p>
          )}
        </div>

        {/* Action Buttons (Primary = Back to Previous Page) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#C8FF3D] hover:bg-[#B8F229] text-[#0B0B0F] border border-[#121212]/10 shadow-xs transition-colors motion-reduce:transition-none cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali Sebelumnya</span>
          </button>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#F4F1EA] hover:bg-[#EAE5D9] dark:bg-[#1C1C26] dark:hover:bg-[#262634] text-[#121212] dark:text-[#F2F2EE] border border-[#DCD6C8] dark:border-[#2C2C3A] transition-colors motion-reduce:transition-none cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Lagi</span>
            </button>
          )}

          <Link
            href={fallbackHref}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9]/60 dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE] dark:hover:bg-[#1C1C26] border border-transparent hover:border-[#DCD6C8] dark:hover:border-[#2C2C3A] transition-colors motion-reduce:transition-none"
          >
            <Home className="w-4 h-4" />
            <span>{fallbackLabel}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

