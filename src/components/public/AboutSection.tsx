'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Profile, AboutHighlight, FunFactItem } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import {
  GraduationCap,
  Terminal,
  Database,
  Sparkles,
  CheckCircle2,
  Cpu,
  Network,
  Layout,
  Server,
  Code2,
  Wrench,
  BookOpen,
  Radio,
  FolderKanban,
  Layers,
  Award,
  Briefcase,
  Clock,
  Shuffle,
  Lightbulb,
} from 'lucide-react';

interface LiveCmsStats {
  projectsCount: number;
  skillsCount: number;
  achievementsCount: number;
  experiencesCount: number;
  lastUpdated?: string;
}

interface AboutSectionProps {
  profile: Profile;
  title?: string;
  subtitle?: string;
  highlights?: AboutHighlight[];
  funFacts?: FunFactItem[];
  cmsStats?: LiveCmsStats;
}

const DEFAULT_FUN_FACTS: FunFactItem[] = [
  {
    id: 'ff-1',
    tag: '01 · Builder Habit',
    title: 'I turn organization headaches into custom web apps',
    body: 'Instead of juggling spreadsheets for campus organizations, I usually end up building full portals with QR attendance, e-voting, and automated .xlsx exports.',
  },
  {
    id: 'ff-2',
    tag: '02 · Game Craft',
    title: 'I love building multiplayer & arena games from scratch',
    body: 'From a 20-role Indonesian Werewolf game with a procedural Web Audio synth (Desa Kabut) to a 40-vault binary math arena in Flutter (BICHAMP).',
  },
  {
    id: 'ff-3',
    tag: '03 · Dual Hat',
    title: 'Code by night, student organization leadership by day',
    body: 'Balancing Informatics Engineering coursework with roles across GenBI Komisariat PNL, HIMATIK, KOMIT, and IECLOP keeps both technical and leadership muscles sharp.',
  },
  {
    id: 'ff-4',
    tag: '04 · Shortcut Nerd',
    title: 'Keyboard-first workflow everywhere',
    body: 'If a web app has a Ctrl+K command palette, I will probably use it more than the navbar—which is exactly why this portfolio has one too.',
  },
  {
    id: 'ff-5',
    tag: '05 · Clean Systems',
    title: 'Obsessed with clean schemas & subtle micro-interactions',
    body: 'Good software feels effortless on the surface only because the database schema, security rules, and UI motion are carefully engineered underneath.',
  },
];

function formatEnglishDate(dateStr?: string | null): string {
  if (!dateStr) return 'Recently';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function AboutSection({
  profile,
  title = 'About Me',
  subtitle = 'Background & Profile',
  highlights,
  funFacts,
  cmsStats,
}: AboutSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [factIndex, setFactIndex] = useState(0);
  const activeFacts =
    funFacts && funFacts.length > 0 ? funFacts : DEFAULT_FUN_FACTS;

  const getHighlightIcon = (iconName?: string) => {
    const cls = 'w-4 h-4 text-[var(--pub-accent-text)]';
    switch (iconName?.toLowerCase()) {
      case 'graduationcap':
        return <GraduationCap className={cls} />;
      case 'terminal':
        return <Terminal className={cls} />;
      case 'database':
        return <Database className={cls} />;
      case 'sparkles':
        return <Sparkles className={cls} />;
      case 'cpu':
        return <Cpu className={cls} />;
      case 'network':
        return <Network className={cls} />;
      case 'layout':
        return <Layout className={cls} />;
      case 'server':
        return <Server className={cls} />;
      case 'code2':
        return <Code2 className={cls} />;
      case 'bookopen':
        return <BookOpen className={cls} />;
      default:
        return <Wrench className={cls} />;
    }
  };

  const activeHighlights =
    highlights && highlights.length > 0
      ? highlights
      : [
          {
            id: 'ah-1',
            icon_name: 'GraduationCap',
            title: 'Academic Foundation',
            description:
              'Informatics Engineering student grounded in algorithms, computer networks, and structured software engineering.',
          },
          {
            id: 'ah-2',
            icon_name: 'Terminal',
            title: 'Full-Stack Engineering',
            description:
              'Shipping end-to-end web and cross-platform apps with Next.js, React, TypeScript, Flutter, and real-time backends.',
          },
          {
            id: 'ah-3',
            icon_name: 'Database',
            title: 'Data & Security',
            description:
              'Designing normalized PostgreSQL schemas, Row Level Security policies, Supabase Auth, and resilient API workflows.',
          },
          {
            id: 'ah-4',
            icon_name: 'Sparkles',
            title: 'Interactive Craft',
            description:
              'Focused on crisp visual hierarchy, tactile motion, accessibility, and fast performance across desktop and mobile.',
          },
        ];

  const principles = [
    'Clean Code & Modular Architecture',
    'Responsive & Mobile-First Craft',
    'Relational Database Normalization',
    'Security & Performance Oriented',
  ];

  const activeFact = activeFacts[factIndex % activeFacts.length] || DEFAULT_FUN_FACTS[0];

  return (
    <section
      id="about"
      className="relative py-14 sm:py-20 lg:py-24 bg-[var(--sec-about-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)] overflow-hidden transition-colors"
    >
      {/* Animated Geometric Wireframe Accent */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 text-[var(--pub-accent-text)] opacity-[0.09] dark:opacity-[0.12]"
      >
        <circle cx="120" cy="120" r="100" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" />
        <rect x="52" y="52" width="136" height="136" rx="18" fill="none" stroke="currentColor" strokeWidth="1" />
        <rect x="76" y="76" width="88" height="88" rx="12" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(45 120 120)" />
      </motion.svg>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Editorial Section Header */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="mb-10 sm:mb-12 space-y-2"
        >
          <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
            01 // {subtitle}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
            {title}
          </h2>
        </motion.div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
          {/* Box 1: Editorial Bio & Principles (8 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-8"
          >
            <SpotlightCard className="h-full p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6">
              <div className="space-y-3.5 sm:space-y-4">
                <p className="font-display text-lg sm:text-2xl font-bold leading-snug text-[var(--pub-text)]">
                  {profile.about_content}
                </p>

                <p className="text-sm sm:text-base text-[var(--pub-text-secondary)] leading-relaxed">
                  In every project I ship, the goal goes beyond making things work—it is about
                  maintainable architecture, clean relational data design, and responsive interfaces
                  that feel genuinely great to use.
                </p>
              </div>

              <div className="pt-5 border-t border-[var(--pub-border)] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {principles.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] text-xs font-medium text-[var(--pub-text)]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[var(--pub-accent-text)] shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Box 2: Widget "Live from CMS" (4 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="lg:col-span-4"
          >
            <SpotlightCard className="h-full p-5 sm:p-7 flex flex-col justify-between gap-4 sm:gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/25">
                    <Radio className="w-3.5 h-3.5 text-[var(--pub-accent-text)] animate-pulse" aria-hidden="true" />
                    <span className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[var(--pub-accent-text)]">
                      Live from CMS
                    </span>
                  </div>
                  <span className="font-mono-tech text-[10px] uppercase text-[var(--pub-text-muted)]">
                    SYNCED
                  </span>
                </div>

                <p className="text-xs text-[var(--pub-text-secondary)] leading-relaxed">
                  All public portfolio data is dynamically served from the live CMS snapshot.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                  <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                    <span className="font-mono-tech text-[10px] uppercase">Projects</span>
                    <FolderKanban className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  </div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--pub-text)]">
                    {cmsStats?.projectsCount ?? 0}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                  <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                    <span className="font-mono-tech text-[10px] uppercase">Skills</span>
                    <Layers className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  </div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--pub-text)]">
                    {cmsStats?.skillsCount ?? 0}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                  <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                    <span className="font-mono-tech text-[10px] uppercase">Certificates</span>
                    <Award className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  </div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--pub-text)]">
                    {cmsStats?.achievementsCount ?? 0}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)]">
                  <div className="flex items-center justify-between text-[var(--pub-text-muted)] mb-1">
                    <span className="font-mono-tech text-[10px] uppercase">Experience</span>
                    <Briefcase className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  </div>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--pub-text)]">
                    {cmsStats?.experiencesCount ?? 0}
                  </p>
                </div>
              </div>

              <div className="pt-3.5 border-t border-[var(--pub-border)] flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[var(--pub-text-muted)]">
                  <Clock className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                  Last published
                </span>
                <span className="font-mono-tech font-semibold text-[var(--pub-text)] text-right">
                  {formatEnglishDate(cmsStats?.lastUpdated || profile.updated_at)}
                </span>
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Box 3: Interactive "Fun Facts About Me" Bento Card (12 cols) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay: 0.12 }}
            className="lg:col-span-12"
          >
            <SpotlightCard className="p-5 sm:p-7">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--pub-accent)] text-[var(--pub-accent-ink)] font-mono-tech text-[11px] font-bold uppercase tracking-wider">
                      <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                      Fun Facts About Me
                    </span>
                    <span className="font-mono-tech text-xs text-[var(--pub-accent-text)] font-semibold">
                      {activeFact.tag}
                    </span>
                  </div>

                  <div className="min-h-[76px] sm:min-h-[64px]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeFact.tag}
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
                        className="space-y-1.5"
                      >
                        <h3 className="font-display text-lg sm:text-xl font-extrabold text-[var(--pub-text)]">
                          {activeFact.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--pub-text-secondary)] leading-relaxed max-w-3xl">
                          {activeFact.body}
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 w-full md:w-auto shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[var(--pub-border)]">
                  <button
                    type="button"
                    onClick={() => setFactIndex((prev) => (prev + 1) % activeFacts.length)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--pub-border-strong)] bg-[var(--pub-surface-elevated)] hover:border-[var(--pub-accent-text)] font-mono-tech text-xs font-semibold text-[var(--pub-text)] transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" aria-hidden="true" />
                    <span>Next Fact</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {activeFacts.map((f, idx) => (
                      <button
                        key={f.id || f.tag}
                        type="button"
                        onClick={() => setFactIndex(idx)}
                        aria-label={`Read fun fact ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === factIndex % activeFacts.length
                            ? 'w-6 bg-[var(--pub-accent-text)]'
                            : 'w-2 bg-[var(--pub-border-strong)] hover:bg-[var(--pub-text-muted)]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Boxes 4..N: Dynamic Highlight Bento Cards */}
          {activeHighlights.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="lg:col-span-3 sm:col-span-6"
            >
              <SpotlightCard className="h-full p-5 flex flex-col justify-between gap-4 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-[var(--pub-accent-soft)] border border-[var(--pub-accent-text)]/20 flex items-center justify-center">
                    {getHighlightIcon(item.icon_name)}
                  </div>
                  <span className="font-mono-tech text-[11px] font-semibold text-[var(--pub-text-muted)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display font-bold text-base text-[var(--pub-text)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--pub-text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
