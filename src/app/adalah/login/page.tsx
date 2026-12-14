'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/lib/auth/auth-context';
import { useToast } from '@/components/feedback/ToastContext';
import { Mail, Lock, ArrowLeft, LogIn, Clock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/admin';
  const reasonParam = searchParams.get('reason');

  const { login } = useAuth();
  const { success, error: toastError } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [dismissedTimeout, setDismissedTimeout] = useState(false);

  const isIdleTimeout =
    !dismissedTimeout &&
    (reasonParam === 'idle_timeout' ||
      (typeof window !== 'undefined' &&
        sessionStorage.getItem('abrar_auth_timeout_reason') === 'idle_timeout'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setDismissedTimeout(true);

    if (!email || !password) {
      setErrorMessage('Mohon lengkapi email dan kata sandi.');
      return;
    }

    setIsLoading(true);
    const res = await login(email, password);
    setIsLoading(false);

    if (res.success) {
      success('Autentikasi berhasil! Mengarahkan ke studio admin...');
      const safeRedirect =
        redirectUrl.startsWith('/admin') || redirectUrl.startsWith('/preview')
          ? redirectUrl
          : '/admin';
      router.push(safeRedirect);
    } else {
      const err = res.error || 'Autentikasi gagal. Silakan periksa kembali kredensial Anda.';
      setErrorMessage(err);
      toastError(err);
    }
  };

  return (
    <div className="w-full max-w-md relative z-10">
      {/* Back Link */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[#5B5954] hover:text-[#2B5400] dark:text-[#B7B7C2] dark:hover:text-[#C8FF3D] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Website Publik</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2B5400]/10 dark:bg-[#C8FF3D]/12 border border-[#2B5400]/20 dark:border-[#C8FF3D]/25 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#2B5400] dark:text-[#C8FF3D]">
          <ShieldCheck className="w-3 h-3" />
          Protected Gate
        </span>
      </div>

      {/* Ink & Signal Login Card */}
      <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-5 sm:p-8 shadow-2xl space-y-5 sm:space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F3F0E9] mx-auto shadow-[0_12px_30px_-10px_rgba(200,255,61,0.35)]">
            <Image
              src="/images/brand-logo-ink.svg"
              alt="Abrar Studio"
              fill
              sizes="56px"
              priority
              className="object-contain"
            />
          </div>
          <div className="space-y-1">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#2B5400] dark:text-[#C8FF3D] font-bold">
              Ink &amp; Signal • CMS Studio
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#121212] dark:text-[#F2F2EE]">
              Portfolio Admin
            </h1>
            <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">
              Masuk dengan akun Supabase Auth untuk mengelola konten website
            </p>
          </div>
        </div>

        {/* 15-Minute Inactivity Alert */}
        {isIdleTimeout && (
          <div className="p-3.5 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/40 dark:bg-[#362A12] dark:border-[#FACC15]/30 text-[#854D0E] dark:text-[#FACC15] text-xs space-y-1">
            <div className="flex items-center gap-2 font-bold">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Sesi Berakhir Otomatis (15 Menit)</span>
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">
              Demi keamanan tingkat tinggi, akses diputus karena tidak ada aktivitas selama 15 menit. Silakan login kembali.
            </p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#EF4444]/30 text-[#991B1B] dark:bg-[#3B1820] dark:text-[#FCA5A5] text-xs font-medium">
              {errorMessage}
            </div>
          )}

          <Input
            label="Email Administrator"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@domain.com"
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />

          <Input
            label="Kata Sandi"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <div className="pt-2">
            <Button
              type="submit"
              variant="admin-primary"
              size="lg"
              isLoading={isLoading}
              className="w-full font-display font-bold"
              leftIcon={<LogIn className="w-4 h-4" />}
            >
              Masuk ke Studio Admin
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SecretLoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F4F1EA] dark:bg-[#0B0B0F] text-[#121212] dark:text-[#F2F2EE] ink-grid-bg transition-colors relative overflow-hidden">
      {/* Signal Lime Ambient Glow */}
      <div
        className="absolute -top-24 right-1/4 w-[420px] h-[420px] rounded-full opacity-35 dark:opacity-25 blur-[120px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, #C8FF3D 0%, transparent 70%)' }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-24 left-1/4 w-[360px] h-[360px] rounded-full opacity-20 dark:opacity-15 blur-[110px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, #2B5400 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      <Suspense
        fallback={
          <div className="font-mono-tech text-xs text-[#5B5954] dark:text-[#8C8C99]">
            Loading auth portal...
          </div>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
