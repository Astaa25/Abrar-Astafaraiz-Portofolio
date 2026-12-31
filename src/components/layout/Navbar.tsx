'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/lib/theme/theme-context';
import { Moon, Sun, Menu, X, Search } from 'lucide-react';
import { Project, SectionSetting } from '@/types/database';
import { SafeImage } from '@/components/ui/SafeImage';
import { CommandPalette } from '@/components/layout/CommandPalette';
import {
  PROGRAMMATIC_SCROLL_EVENT,
  isProgrammaticScrollActive,
  smoothScrollToSection,
} from '@/lib/utils/smooth-scroll';

interface NavbarProps {
  sections: SectionSetting[];
  projects?: Project[];
  displayName?: string;
  siteLogoUrl?: string | null;
  siteLogoInitials?: string;
  siteLogoShape?: 'rounded' | 'circle';
}

export function Navbar({
  sections,
  projects = [],
  displayName = 'Abrar Astafaraiz',
  siteLogoUrl,
  siteLogoInitials = 'AA',
  siteLogoShape = 'rounded',
}: NavbarProps) {
  const pathname = usePathname();
  const { publicTheme, togglePublicTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  const isHomePage = pathname === '/' || pathname === '/preview';

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileMenuOpen(false);
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Track scroll position & active section on home
  const hashSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleProgrammaticNav = (e: Event) => {
      const custom = e as CustomEvent<{ sectionKey?: string }>;
      if (custom.detail?.sectionKey) {
        setActiveSection(custom.detail.sectionKey);
      }
    };

    window.addEventListener(PROGRAMMATIC_SCROLL_EVENT, handleProgrammaticNav);
    return () => {
      window.removeEventListener(PROGRAMMATIC_SCROLL_EVENT, handleProgrammaticNav);
    };
  }, []);

  useEffect(() => {
    const syncUrlHashDebounced = (currentKey: string) => {
      if (hashSyncTimerRef.current) {
        clearTimeout(hashSyncTimerRef.current);
      }
      hashSyncTimerRef.current = setTimeout(() => {
        if (
          typeof window === 'undefined' ||
          window.location.pathname !== '/' ||
          isProgrammaticScrollActive()
        ) {
          return;
        }
        const currentHash = window.location.hash.replace('#', '');
        if (currentKey !== 'hero' && currentHash !== currentKey) {
          history.replaceState(null, '', `#${currentKey}`);
        } else if (currentKey === 'hero' && currentHash) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }, 180);
    };

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16);

      if (!isHomePage || isProgrammaticScrollActive()) return;

      let matchedKey = sections[0]?.section_key || 'hero';
      for (let i = sections.length - 1; i >= 0; i--) {
        const key = sections[i].section_key;
        const el = document.getElementById(key);
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= 160) {
            matchedKey = key;
            break;
          }
        }
      }

      setActiveSection(matchedKey);
      syncUrlHashDebounced(matchedKey);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (hashSyncTimerRef.current) {
        clearTimeout(hashSyncTimerRef.current);
      }
    };
  }, [sections, isHomePage]);

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, sectionKey: string) => {
      if (!isHomePage) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

      e.preventDefault();
      setMobileMenuOpen(false);
      setActiveSection(sectionKey);
      smoothScrollToSection(sectionKey, { updateHistory: 'push' });
    },
    [isHomePage]
  );

  const handleClosePalette = useCallback(() => {
    setPaletteOpen(false);
  }, []);

  const navItems = sections.filter((s) => s.is_visible && s.show_in_nav);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-200 ${
          isScrolled || mobileMenuOpen
            ? 'bg-[var(--pub-bg)]/90 backdrop-blur-md border-b border-[var(--pub-border)] py-2.5'
            : 'bg-transparent py-3.5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            {/* Compact Brand Identity */}
            <Link
              href={isHomePage ? '#hero' : '/'}
              onClick={(e) => handleNavClick(e, 'hero')}
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 group focus:outline-none"
            >
              {siteLogoUrl ? (
                <div
                  className={`relative w-8 h-8 overflow-hidden bg-[var(--pub-surface)] border border-[var(--pub-border-strong)] shrink-0 ${
                    siteLogoShape === 'circle' ? 'rounded-full' : 'rounded-lg'
                  }`}
                >
                  <SafeImage
                    src={siteLogoUrl}
                    alt={displayName}
                    fill
                    sizes="32px"
                    className={siteLogoShape === 'circle' ? 'object-cover' : 'object-contain p-0.5'}
                  />
                </div>
              ) : (
                <div
                  className={`w-8 h-8 bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] flex items-center justify-center font-display font-extrabold text-xs tracking-tight shrink-0 ${
                    siteLogoShape === 'circle' ? 'rounded-full' : 'rounded-lg'
                  }`}
                >
                  {siteLogoInitials || 'AA'}
                </div>
              )}
              <span className="font-display font-bold text-sm sm:text-base tracking-tight text-[var(--pub-text)] group-hover:text-[var(--pub-accent-text)] transition-colors truncate">
                {displayName}
              </span>
            </Link>

            {/* Compact Desktop Navigation Links */}
            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = isHomePage && activeSection === item.section_key;
                const href = isHomePage ? `#${item.section_key}` : `/#${item.section_key}`;
                return (
                  <Link
                    key={item.id}
                    href={href}
                    onClick={(e) => handleNavClick(e, item.section_key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'text-[var(--pub-text)] bg-[var(--pub-surface)] border border-[var(--pub-border)]'
                        : 'text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)] hover:bg-[var(--pub-surface-soft)]/60 border border-transparent'
                    }`}
                  >
                    {isActive && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[var(--pub-accent-text)]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.nav_label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls: Command Palette Trigger + Theme Toggle + Mobile Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open Command Palette (Ctrl+K)"
                className="w-9 h-9 sm:w-auto sm:h-auto inline-flex items-center justify-center sm:gap-2 sm:px-2.5 sm:py-1.5 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] text-xs text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)] transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                <span className="hidden sm:inline font-mono-tech text-[11px]">Search</span>
                <kbd className="hidden sm:inline-block font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] text-[var(--pub-text-muted)]">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={togglePublicTheme}
                aria-label={
                  publicTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
                }
                title={publicTheme === 'light' ? 'Dark Mode' : 'Light Mode'}
                className="w-9 h-9 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)] flex items-center justify-center transition-colors cursor-pointer"
              >
                {publicTheme === 'light' ? (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
                className="md:hidden w-9 h-9 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] text-[var(--pub-text)] flex items-center justify-center transition-colors cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Drawer (ZERO admin/login links) */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-2.5 rounded-2xl bg-[var(--pub-surface)] border border-[var(--pub-border-strong)] p-3 shadow-2xl max-h-[calc(100vh-5.5rem)] overflow-y-auto">
              <div className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const isActive = isHomePage && activeSection === item.section_key;
                  const href = isHomePage ? `#${item.section_key}` : `/#${item.section_key}`;
                  return (
                    <Link
                      key={item.id}
                      href={href}
                      onClick={(e) => handleNavClick(e, item.section_key)}
                      className={`px-3 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-between ${
                        isActive
                          ? 'bg-[var(--pub-accent-soft)] text-[var(--pub-text)] font-semibold'
                          : 'text-[var(--pub-text-secondary)] hover:bg-[var(--pub-surface-soft)] hover:text-[var(--pub-text)]'
                      }`}
                    >
                      <span>{item.nav_label}</span>
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--pub-accent-text)]" />
                      )}
                    </Link>
                  );
                })}

                <div className="pt-2 mt-1 border-t border-[var(--pub-border)] flex items-center justify-between px-3 py-2">
                  <span className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
                    Theme: {publicTheme === 'dark' ? 'Ink Dark' : 'Warm Cream'}
                  </span>
                  <button
                    type="button"
                    onClick={togglePublicTheme}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono-tech font-semibold bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] cursor-pointer"
                  >
                    {publicTheme === 'light' ? (
                      <>
                        <Moon className="w-3.5 h-3.5" />
                        <span>Dark</span>
                      </>
                    ) : (
                      <>
                        <Sun className="w-3.5 h-3.5" />
                        <span>Light</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={handleClosePalette}
        sections={sections}
        projects={projects}
      />
    </>
  );
}
