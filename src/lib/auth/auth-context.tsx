'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface AdminUser {
  id: string;
  email: string;
  name?: string;
  role: string;
}

interface AuthContextType {
  user: AdminUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'abrar_admin_session_auth';
const LAST_ACTIVITY_KEY = 'abrar_admin_last_activity';
const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 Menit Batas Waktu Tanpa Aktivitas
const LOGIN_ROUTE = '/adalah/login';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        if (typeof window !== 'undefined') {
          const lastActivityStr = localStorage.getItem(LAST_ACTIVITY_KEY);
          if (lastActivityStr) {
            const elapsed = Date.now() - parseInt(lastActivityStr, 10);
            if (elapsed >= IDLE_TIMEOUT_MS) {
              const supabase = createClient();
              if (supabase) {
                await supabase.auth.signOut().catch(() => {});
              }
              localStorage.removeItem(AUTH_STORAGE_KEY);
              localStorage.removeItem(LAST_ACTIVITY_KEY);
              document.cookie = 'abrar_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
              sessionStorage.setItem('abrar_auth_timeout_reason', 'idle_timeout');
              setUser(null);
              setIsLoading(false);
              return;
            }
          }
        }

        const supabase = createClient();
        if (supabase) {
          const {
            data: { user: sbUser },
          } = await supabase.auth.getUser();
          if (sbUser) {
            setUser({
              id: sbUser.id,
              email: sbUser.email || 'admin@abrar-astafaraiz.local',
              name:
                (sbUser.user_metadata?.display_name as string) ||
                (sbUser.user_metadata?.full_name as string) ||
                'Abrar Astafaraiz',
              role: 'admin',
            });
            if (typeof window !== 'undefined') {
              localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
            }
            setIsLoading(false);
            return;
          }
          // Supabase configured but no valid session -> clear stale local state
          if (typeof window !== 'undefined') {
            localStorage.removeItem(AUTH_STORAGE_KEY);
          }
          setUser(null);
          setIsLoading(false);
          return;
        }

        // Local-only fallback when Supabase env is not configured
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem(AUTH_STORAGE_KEY);
          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed && parsed.email) {
              setUser(parsed);
              localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
            }
          }
        }
      } catch (err) {
        console.warn('Auth check error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // 15-Minute Inactivity Auto-Logout Tracker
  useEffect(() => {
    if (!user) return;

    let lastRecorded = Date.now();
    localStorage.setItem(LAST_ACTIVITY_KEY, lastRecorded.toString());

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastRecorded > 5000) {
        lastRecorded = now;
        localStorage.setItem(LAST_ACTIVITY_KEY, now.toString());
      }
    };

    const handleCutAccess = () => {
      try {
        const supabase = createClient();
        if (supabase) {
          supabase.auth.signOut().catch(() => {});
        }
      } catch {}
      setUser(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        document.cookie = 'abrar_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        sessionStorage.setItem('abrar_auth_timeout_reason', 'idle_timeout');
      }
      router.push(`${LOGIN_ROUTE}?reason=idle_timeout`);
    };

    const checkIdle = () => {
      if (typeof window === 'undefined') return;
      const storedLast = localStorage.getItem(LAST_ACTIVITY_KEY);
      if (!storedLast) return;
      const elapsed = Date.now() - parseInt(storedLast, 10);
      if (elapsed >= IDLE_TIMEOUT_MS) {
        handleCutAccess();
      }
    };

    const intervalId = setInterval(checkIdle, 10000);

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkIdle();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', checkIdle);

    return () => {
      clearInterval(intervalId);
      events.forEach((evt) => window.removeEventListener(evt, recordActivity));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', checkIdle);
    };
  }, [user, router]);

  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data?.user) {
          const adminUser: AdminUser = {
            id: data.user.id,
            email: data.user.email || email,
            name:
              (data.user.user_metadata?.display_name as string) ||
              (data.user.user_metadata?.full_name as string) ||
              'Abrar Astafaraiz',
            role: 'admin',
          };
          setUser(adminUser);
          if (typeof window !== 'undefined') {
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(adminUser));
            localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
            sessionStorage.removeItem('abrar_auth_timeout_reason');
          }
          setIsLoading(false);
          return { success: true };
        }

        setIsLoading(false);
        return {
          success: false,
          error: error?.message || 'Kredensial Supabase Auth tidak valid.',
        };
      }

      setIsLoading(false);
      return {
        success: false,
        error: 'Supabase Auth belum dikonfigurasi pada environment aplikasi.',
      };
    } catch {
      setIsLoading(false);
      return { success: false, error: 'Terjadi kesalahan sistem saat autentikasi.' };
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      setUser(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        sessionStorage.removeItem('abrar_auth_timeout_reason');
        document.cookie = 'abrar_admin_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      }
      router.push(LOGIN_ROUTE);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
