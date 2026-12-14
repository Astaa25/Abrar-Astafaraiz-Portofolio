'use client';

import React, { useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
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
  title = 'Get in Touch',
  subtitle = 'Direct Contact & Socials',
}: ContactSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);

  const orbX = useMotionValue(0);
  const orbY = useMotionValue(0);
  const smoothOrbX = useSpring(orbX, { stiffness: 75, damping: 24 });
  const smoothOrbY = useSpring(orbY, { stiffness: 75, damping: 24 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    orbX.set(((e.clientX - rect.left) / rect.width - 0.5) * 70);
    orbY.set(((e.clientY - rect.top) / rect.height - 0.5) * 45);
  };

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
      onMouseMove={handleMouseMove}
      className="relative py-14 sm:py-20 lg:py-24 bg-[var(--sec-contact-bg)] text-[var(--pub-text)] overflow-hidden transition-colors"
    >
      {/* Interactive Cursor-Tracking Signal Orb + Concentric Radar Rings */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { x: smoothOrbX, y: smoothOrbY }}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full blur-[130px] opacity-45"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background: 'radial-gradient(circle, var(--pub-accent-soft) 0%, transparent 70%)',
          }}
        />
      </motion.div>

      <motion.div
        aria-hidden="true"
        animate={prefersReducedMotion ? undefined : { scale: [1, 1.07, 1], opacity: [0.16, 0.28, 0.16] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-24 -bottom-24 w-80 h-80 rounded-full border border-dashed border-[var(--pub-accent-text)]/35"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10"
        >
          <div className="space-y-1.5 sm:space-y-2">
            <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
              06 // {subtitle}
            </span>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
              {title}
            </h2>
          </div>
          <p className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
            Open for engineering collaborations, product builds, &amp; technical discussions.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <SpotlightCard className="h-full p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6">
              <div className="space-y-3 sm:space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Direct Channel</span>
                </div>

                <h3 className="font-display text-xl sm:text-3xl font-extrabold leading-tight text-[var(--pub-text)]">
                  {contactInfo.cta_heading || "Let's Build Something Meaningful."}
                </h3>

                <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed max-w-xl">
                  {contactInfo.cta_subtext ||
                    'Open to software engineering collaborations, web development projects, or connecting with fellow builders.'}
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
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-5 rounded-2xl p-5 sm:p-8 bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] flex flex-col justify-between gap-5 sm:gap-6 border border-black/10"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider opacity-80">
                  Direct Email
                </span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/10 hover:bg-black/20 font-mono-tech text-[11px] font-bold transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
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
                <span>Send Email Now</span>
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#C8FF3D]" />
            </a>
          </motion.div>

          <div className="lg:col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {socialLinks.map((s, idx) => (
              <motion.div
                key={s.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
              >
                <SpotlightCard className="h-full hover:-translate-y-1">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col justify-between gap-3 sm:gap-4 p-4 sm:p-5 h-full group/link"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[var(--pub-surface-soft)] border border-[var(--pub-border)] flex items-center justify-center text-[var(--pub-accent-text)] group-hover/link:border-[var(--pub-accent-text)] transition-colors">
                        {getIcon(s.icon_name || s.platform)}
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[var(--pub-text-muted)] group-hover/link:text-[var(--pub-accent-text)] group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-all" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs sm:text-sm text-[var(--pub-text)] truncate">
                        {s.label}
                      </p>
                      <p className="font-mono-tech text-[10px] sm:text-[11px] text-[var(--pub-text-muted)] truncate mt-0.5">
                        {s.url.replace(/^mailto:/, '').replace(/^https?:\/\/(www\.)?/, '')}
                      </p>
                    </div>
                  </a>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
