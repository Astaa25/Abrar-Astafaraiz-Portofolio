'use client';

import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Skill } from '@/types/database';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import {
  Code2,
  FileCode2,
  Terminal,
  FileCode,
  Cpu,
  Layers,
  Atom,
  Server,
  Palette,
  Database,
  ShieldCheck,
  DatabaseZap,
  GitBranch,
  Box,
  TerminalSquare,
  Layout,
  Network,
  Wrench,
  Router,
  Activity,
  ShieldAlert,
  Image as ImageIcon,
  PenTool,
  Video,
  Film,
  Music,
  Coffee,
  Zap,
  HardDrive,
  ChevronDown,
  ChevronUp,
  Search,
} from 'lucide-react';

interface SkillsSectionProps {
  skills: Skill[];
  title?: string;
  subtitle?: string;
}

const PREFERRED_ORDER = [
  'Programming Languages',
  'Web Development',
  'Database Management',
  'Network & Security',
  'UI/UX Design',
  'Tools & Platforms',
];

function SkillIcon({ iconName, className = 'w-3.5 h-3.5' }: { iconName?: string | null; className?: string }) {
  switch (iconName?.toLowerCase()) {
    case 'code2':
      return <Code2 className={className} />;
    case 'filecode2':
      return <FileCode2 className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'filecode':
      return <FileCode className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'server':
      return <Server className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'shieldcheck':
      return <ShieldCheck className={className} />;
    case 'databasezap':
      return <DatabaseZap className={className} />;
    case 'gitbranch':
      return <GitBranch className={className} />;
    case 'box':
      return <Box className={className} />;
    case 'terminalsquare':
      return <TerminalSquare className={className} />;
    case 'layout':
      return <Layout className={className} />;
    case 'network':
      return <Network className={className} />;
    case 'router':
      return <Router className={className} />;
    case 'activity':
      return <Activity className={className} />;
    case 'shieldalert':
      return <ShieldAlert className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'pentool':
      return <PenTool className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'harddrive':
      return <HardDrive className={className} />;
    default:
      return <Wrench className={className} />;
  }
}

export function SkillsSection({
  skills,
  title = 'Skills & Tech Stack',
  subtitle = 'Technologies & Tools',
}: SkillsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [showFullCatalog, setShowFullCatalog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const visibleSkills = useMemo(() => {
    return (skills || []).filter((s) => s.is_visible !== false);
  }, [skills]);

  const groupedCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = query
      ? visibleSkills.filter(
          (s) =>
            s.name.toLowerCase().includes(query) ||
            s.category.toLowerCase().includes(query) ||
            (s.description && s.description.toLowerCase().includes(query))
        )
      : visibleSkills;

    const map = new Map<string, Skill[]>();
    for (const sk of filtered) {
      const cat = sk.category || 'Other Technical Skills';
      const list = map.get(cat) || [];
      list.push(sk);
      map.set(cat, list);
    }

    return Array.from(map.entries()).sort(([a], [b]) => {
      const idxA = PREFERRED_ORDER.indexOf(a);
      const idxB = PREFERRED_ORDER.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [visibleSkills, searchQuery]);

  const getProficiencyDotColor = (label?: string | null) => {
    switch (label?.toLowerCase()) {
      case 'advanced':
        return 'bg-[var(--pub-accent-text)]';
      case 'proficient':
        return 'bg-[var(--pub-text)]';
      default:
        return 'bg-[var(--pub-text-muted)]';
    }
  };

  const getBentoColSpan = (total: number, index: number) => {
    if (total === 1) return 'lg:col-span-12';
    if (total % 2 === 1 && index === total - 1) return 'lg:col-span-12';
    return index % 4 === 0 || index % 4 === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
  };

  if (visibleSkills.length === 0) return null;

  return (
    <section
      id="skills"
      className="relative py-14 sm:py-20 lg:py-24 bg-[var(--sec-skills-bg)] text-[var(--pub-text)] border-b border-[var(--pub-border)] overflow-hidden transition-colors"
    >
      {/* Subtle Dot-Matrix Technical Pattern & Floating Signal Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25"
        style={{
          backgroundImage: 'radial-gradient(var(--pub-border-strong) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, 30, 0], y: [0, -20, 0] }
        }
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-24 right-10 w-[420px] h-[420px] rounded-full blur-[120px] opacity-60"
        style={{
          background: 'radial-gradient(circle, var(--pub-accent-soft) 0%, transparent 70%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header + Controls */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8 sm:mb-10"
        >
          <div className="space-y-1.5 sm:space-y-2">
            <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.18em] text-[var(--pub-accent-text)]">
              02 // {subtitle}
            </span>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--pub-text)]">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--pub-text-secondary)] max-w-2xl">
              Technologies, languages, and tools I work with.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
            <div className="relative flex-1 min-w-[160px] sm:flex-none">
              <Search
                className="w-3.5 h-3.5 text-[var(--pub-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skills..."
                aria-label="Search skills"
                className="pl-8 pr-3 py-2 rounded-xl text-xs bg-[var(--pub-surface)] border border-[var(--pub-border)] text-[var(--pub-text)] placeholder:text-[var(--pub-text-muted)] focus:border-[var(--pub-accent-text)] focus:outline-none w-full sm:w-52"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowFullCatalog((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-mono-tech font-semibold border border-[var(--pub-border-strong)] bg-[var(--pub-surface)] hover:border-[var(--pub-accent-text)] text-[var(--pub-text)] transition-colors cursor-pointer shrink-0"
            >
              {showFullCatalog ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" />
                  <span>Compact View</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--pub-accent-text)]" />
                  <span>Show All Details</span>
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* Proficiency Legend */}
        <div className="flex flex-wrap items-center gap-4 mb-6 font-mono-tech text-[11px] text-[var(--pub-text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--pub-accent-text)]" />
            Advanced
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--pub-text)]" />
            Proficient
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--pub-text-muted)]" />
            Familiar
          </span>
        </div>

        {/* Bento Stack Tree Grid */}
        {groupedCategories.length === 0 ? (
          <SpotlightCard className="p-10 text-center">
            <p className="font-mono-tech text-xs text-[var(--pub-text-muted)]">
              No skills matched &ldquo;{searchQuery}&rdquo;.
            </p>
          </SpotlightCard>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {groupedCategories.map(([category, catSkills], idx) => (
              <motion.div
                key={category}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.4, delay: (idx % 3) * 0.05 }}
                className={getBentoColSpan(groupedCategories.length, idx)}
              >
                <SpotlightCard className="h-full p-4 sm:p-6">
                  <div className="flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-[var(--pub-border)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tech text-xs text-[var(--pub-accent-text)] select-none">
                        ├─
                      </span>
                      <h3 className="font-display font-bold text-base sm:text-lg text-[var(--pub-text)] truncate">
                        {category}
                      </h3>
                    </div>
                    <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded-md bg-[var(--pub-surface-soft)] text-[var(--pub-text-secondary)] border border-[var(--pub-border)] shrink-0">
                      {catSkills.length}
                    </span>
                  </div>

                  {!showFullCatalog ? (
                    <div className="flex flex-wrap gap-2">
                      {catSkills.map((skill) => (
                        <motion.div
                          key={skill.id}
                          whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.02 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                          title={
                            skill.description
                              ? `${skill.name} (${skill.proficiency_label || 'Skilled'}) — ${skill.description}`
                              : skill.name
                          }
                          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] hover:border-[var(--pub-accent-text)] transition-colors"
                        >
                          <span className="text-[var(--pub-accent-text)] shrink-0">
                            <SkillIcon iconName={skill.icon_name} className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs font-semibold text-[var(--pub-text)] whitespace-nowrap">
                            {skill.name}
                          </span>
                          {skill.proficiency_label && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${getProficiencyDotColor(
                                skill.proficiency_label
                              )}`}
                              aria-label={skill.proficiency_label}
                            />
                          )}
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {catSkills.map((skill) => (
                        <div
                          key={skill.id}
                          className="p-3 rounded-xl bg-[var(--pub-surface-elevated)] border border-[var(--pub-border)] hover:border-[var(--pub-accent-text)] transition-colors flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="p-1.5 rounded-lg bg-[var(--pub-accent-soft)] text-[var(--pub-accent-text)] shrink-0">
                                <SkillIcon iconName={skill.icon_name} className="w-3.5 h-3.5" />
                              </span>
                              <span className="font-display font-bold text-xs sm:text-sm text-[var(--pub-text)] truncate">
                                {skill.name}
                              </span>
                            </div>
                            {skill.proficiency_label && (
                              <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--pub-surface-soft)] text-[var(--pub-text-secondary)] border border-[var(--pub-border)] shrink-0">
                                {skill.proficiency_label}
                              </span>
                            )}
                          </div>
                          {skill.description && (
                            <p className="text-[11px] text-[var(--pub-text-secondary)] leading-relaxed">
                              {skill.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
