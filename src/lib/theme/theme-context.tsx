'use client';

import React, { createContext, useContext, useEffect, useCallback, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  publicTheme: ThemeMode;
  togglePublicTheme: () => void;
  adminTheme: ThemeMode;
  toggleAdminTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const PUBLIC_THEME_KEY = 'abrar_public_theme_pref';
const ADMIN_THEME_KEY = 'abrar_admin_theme_pref';
const THEME_EVENT = 'abrar-theme-change';

function isAdminPath(pathname: string): boolean {
  return (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/adalah') ||
    pathname.startsWith('/finance')
  );
}

function subscribeTheme(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getPublicThemeSnapshot(): ThemeMode {
  try {
    const saved = localStorage.getItem(PUBLIC_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return 'dark';
}

function getAdminThemeSnapshot(): ThemeMode {
  try {
    const saved = localStorage.getItem(ADMIN_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const publicTheme = useSyncExternalStore<ThemeMode>(
    subscribeTheme,
    getPublicThemeSnapshot,
    () => 'dark'
  );
  const adminTheme = useSyncExternalStore<ThemeMode>(
    subscribeTheme,
    getAdminThemeSnapshot,
    () => 'light'
  );

  useEffect(() => {
    const isAdmin = isAdminPath(pathname || '/');
    document.documentElement.setAttribute('data-public-theme', publicTheme);
    document.documentElement.setAttribute('data-admin-theme', adminTheme);

    const shouldBeDark = isAdmin ? adminTheme === 'dark' : publicTheme === 'dark';
    if (shouldBeDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [pathname, publicTheme, adminTheme]);

  const togglePublicTheme = useCallback(() => {
    const next: ThemeMode = publicTheme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(PUBLIC_THEME_KEY, next);
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {}
  }, [publicTheme]);

  const toggleAdminTheme = useCallback(() => {
    const next: ThemeMode = adminTheme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(ADMIN_THEME_KEY, next);
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {}
  }, [adminTheme]);

  return (
    <ThemeContext.Provider
      value={{
        publicTheme,
        togglePublicTheme,
        adminTheme,
        toggleAdminTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
