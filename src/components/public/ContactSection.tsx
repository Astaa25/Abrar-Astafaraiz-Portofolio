'use client';

import React, { useState } from 'react';
import { SocialLink, ContactInfoSettings } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { Mail, ArrowUpRight, MapPin, Copy, Check, Send } from 'lucide-react';
import { GithubIcon, LinkedinIcon, InstagramIcon } from '@/components/ui/SocialIcons';

interface ContactSectionProps {
  socialLinks: SocialLink[];
  contactInfo: ContactInfoSettings;
  title?: string;
  subtitle?: string;
}

export function ContactSection({
  socialLinks,
  contactInfo,
  title = 'Hubungi Saya',
  subtitle = 'Contact & Direct Channels',
}: ContactSectionProps) {
  const [copied, setCopied] = useState(false);

  const getIcon = (name: string) => {
    switch (name.toLowerCase()) {
      case 'github':
        return <GithubIcon className="w-5 h-5" />;
      case 'linkedin':
        return <LinkedinIcon className="w-5 h-5" />;
      case 'instagram':
        return <InstagramIcon className="w-5 h-5" />;
      case 'mail':
      case 'email':
        return <Mail className="w-5 h-5" />;
      default:
        return <ArrowUpRight className="w-5 h-5" />;
    }
  };

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (contactInfo.email) {
      navigator.clipboard.writeText(contactInfo.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      id="contact"
      className="py-20 sm:py-24 bg-[var(--pub-bg)] text-[var(--pub-text)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
              06 // {subtitle}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
              {title}
            </h2>
          </div>
          <p className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
            Terbuka untuk kolaborasi proyek, diskusi arsitektur, &amp; peluang teknis.
          </p>
        </div>

        {/* Contact Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Primary Pitch Bento Box (7 cols) */}
          <SpotlightCard className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Direct Channel</span>
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight text-[var(--pub-text)]">
                {contactInfo.cta_heading || 'Mari Bangun Sesuatu yang Berdampak.'}
              </h3>

              <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed max-w-xl">
                {contactInfo.cta_subtext ||
                  'Jika Anda ingin berdiskusi seputar rekayasa perangkat lunak, menanyakan proyek, atau ingin berkolaborasi, silakan hubungi saya langsung melalui saluran di samping.'}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--pub-border)] flex flex-wrap items-center gap-3 font-mono-tech text-xs text-[var(--pub-text-muted)]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] text-[var(--pub-text)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                {contactInfo.location || 'Indonesia'}
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                WIB (UTC+7)
              </span>
            </div>
          </SpotlightCard>

          {/* Signal Lime Email Action Bento Box (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl p-6 sm:p-8 bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] flex flex-col justify-between gap-6 border border-black/10">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider opacity-80">
                  Email Langsung
                </span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/10 hover:bg-black/20 font-mono-tech text-[11px] font-bold transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>

              <p className="font-mono-tech font-bold text-base sm:text-lg break-all leading-snug">
                {contactInfo.email}
              </p>
            </div>

            <a
              href={`mailto:${contactInfo.email}`}
              className="inline-flex items-center justify-between w-full px-4 py-3 rounded-xl bg-[#0B0B0F] hover:bg-[#1B1B24] text-[#F2F2EE] font-display font-bold text-sm transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#C8FF3D]" aria-hidden="true" />
                <span>Kirim Email Sekarang</span>
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#C8FF3D]" />
            </a>
          </div>

          {/* Social Channel Bento Tiles */}
          {socialLinks.map((s) => (
            <div key={s.id} className="lg:col-span-3 sm:col-span-6">
              <SpotlightCard className="h-full">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col justify-between gap-4 p-5 h-full group/link"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] flex items-center justify-center text-[var(--pub-accent-text)] group-hover/link:border-[var(--pub-accent-text)] transition-colors">
                      {getIcon(s.icon_name || s.platform)}
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[var(--pub-text-muted)] group-hover/link:text-[var(--pub-accent-text)] group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-all" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm text-[var(--pub-text)]">
                      {s.label}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[var(--pub-text-muted)] truncate mt-0.5">
                      {s.url.replace(/^mailto:/, '').replace(/^https?:\/\/(www\.)?/, '')}
                    </p>
                  </div>
                </a>
              </SpotlightCard>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
