'use client';

import React from 'react';
import { ArrowUp, Mail, ArrowUpRight } from 'lucide-react';
import { GithubIcon, LinkedinIcon, InstagramIcon } from '@/components/ui/SocialIcons';
import { SocialLink } from '@/types/database';
import { SafeImage } from '@/components/ui/SafeImage';
import { smoothScrollToTop } from '@/lib/utils/smooth-scroll';

interface FooterProps {
  socialLinks: SocialLink[];
  footerText?: string;
  displayName?: string;
  siteLogoUrl?: string | null;
  siteLogoInitials?: string;
  siteLogoShape?: 'rounded' | 'circle';
}

export function Footer({
  socialLinks,
  footerText = '© 2026 Abrar Astafaraiz. Crafted with precision.',
  displayName = 'Abrar Astafaraiz',
  siteLogoUrl,
  siteLogoInitials = 'AA',
  siteLogoShape = 'rounded',
}: FooterProps) {
  const scrollToTop = () => {
    smoothScrollToTop({ updateHistory: 'replace' });
  };

  const getIcon = (name: string) => {
    switch (name.toLowerCase()) {
      case 'github':
        return <GithubIcon className="w-4 h-4" />;
      case 'linkedin':
        return <LinkedinIcon className="w-4 h-4" />;
      case 'instagram':
        return <InstagramIcon className="w-4 h-4" />;
      case 'mail':
      case 'email':
        return <Mail className="w-4 h-4" />;
      default:
        return <ArrowUpRight className="w-4 h-4" />;
    }
  };

  return (
    <footer className="border-t border-[var(--pub-border)] bg-[var(--pub-bg)] text-[var(--pub-text)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 sm:gap-8 pb-8 sm:pb-10 border-b border-[var(--pub-border)]">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {siteLogoUrl ? (
                <div
                  className={`relative w-9 h-9 overflow-hidden bg-[var(--pub-surface)] border border-[var(--pub-border)] shrink-0 ${
                    siteLogoShape === 'circle' ? 'rounded-full' : 'rounded-lg'
                  }`}
                >
                  <SafeImage
                    src={siteLogoUrl}
                    alt={displayName}
                    fill
                    sizes="36px"
                    className={siteLogoShape === 'circle' ? 'object-cover' : 'object-contain p-0.5'}
                  />
                </div>
              ) : (
                <div
                  className={`w-9 h-9 bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] flex items-center justify-center font-display font-extrabold text-xs tracking-tight shrink-0 ${
                    siteLogoShape === 'circle' ? 'rounded-full' : 'rounded-lg'
                  }`}
                >
                  {siteLogoInitials || 'AA'}
                </div>
              )}
              <span className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[var(--pub-text-muted)]">
                Ink &amp; Signal • Portfolio
              </span>
            </div>

            <p className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-none text-[var(--pub-text)]">
              {displayName}
              <span className="text-[var(--pub-accent-text)]">.</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {socialLinks.map((s) => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--pub-border)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] text-xs font-medium text-[var(--pub-text-secondary)] hover:text-[var(--pub-text)] transition-colors"
              >
                <span className="text-[var(--pub-accent-text)]">
                  {getIcon(s.icon_name || s.platform)}
                </span>
                <span>{s.label}</span>
              </a>
            ))}

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] hover:bg-[var(--pub-accent-hover)] transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="pt-5 sm:pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--pub-text-muted)]">
          <p>{footerText}</p>
          <p className="hidden sm:block font-mono-tech text-[11px] uppercase tracking-wider">
            Press <kbd className="px-1.5 py-0.5 rounded border border-[var(--pub-border)] bg-[var(--pub-surface)] text-[var(--pub-text)]">Ctrl K</kbd> for quick navigation
          </p>
        </div>
      </div>
    </footer>
  );
}
