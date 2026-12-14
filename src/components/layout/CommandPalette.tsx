'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from '@/lib/theme/theme-context';
import { Project, SectionSetting } from '@/types/database';
import {
  Search,
  Hash,
  FolderGit2,
  Sun,
  Moon,
  ArrowUp,
  CornerDownLeft,
  X,
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  sections: SectionSetting[];
  projects?: Project[];
}

interface CommandItem {
  id: string;
  group: 'Navigasi Seksi' | 'Studi Kasus Proyek' | 'Tema & Aksi';
  label: string;
  meta?: string;
  keywords: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  sections,
  projects = [],
}: CommandPaletteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { publicTheme, togglePublicTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const visibleSections = useMemo(
    () => (sections || []).filter((s) => s.is_visible !== false),
    [sections]
  );

  const visibleProjects = useMemo(
    () => (projects || []).filter((p) => p.is_visible !== false),
    [projects]
  );

  const items = useMemo<CommandItem[]>(() => {
    const navigateToSection = (sectionKey: string) => {
      onClose();
      if (pathname === '/' || pathname === '/preview') {
        const el = document.getElementById(sectionKey);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      router.push(`/#${sectionKey}`);
    };

    const sectionCommands: CommandItem[] = visibleSections.map((sec) => ({
      id: `sec-${sec.section_key}`,
      group: 'Navigasi Seksi',
      label: sec.title || sec.nav_label,
      meta: `#${sec.section_key}`,
      keywords: `${sec.title} ${sec.nav_label} ${sec.subtitle} ${sec.section_key}`.toLowerCase(),
      icon: <Hash className="w-4 h-4 text-[var(--pub-accent-text)]" aria-hidden="true" />,
      onSelect: () => navigateToSection(sec.section_key),
    }));

    const projectCommands: CommandItem[] = visibleProjects.map((proj) => ({
      id: `proj-${proj.id}`,
      group: 'Studi Kasus Proyek',
      label: proj.title,
      meta: `${proj.year} · ${proj.category}`,
      keywords: `${proj.title} ${proj.category} ${proj.year} ${proj.technologies.join(' ')} ${proj.slug}`.toLowerCase(),
      icon: <FolderGit2 className="w-4 h-4 text-[var(--pub-accent-text)]" aria-hidden="true" />,
      onSelect: () => {
        onClose();
        router.push(`/projects/${proj.slug}`);
      },
    }));

    const actionCommands: CommandItem[] = [
      {
        id: 'action-theme',
        group: 'Tema & Aksi',
        label:
          publicTheme === 'dark'
            ? 'Beralih ke Mode Terang (Warm Cream)'
            : 'Beralih ke Mode Gelap (Obsidian Ink)',
        meta: 'Toggle Theme',
        keywords: 'tema theme dark light mode gelap terang ink signal'.toLowerCase(),
        icon:
          publicTheme === 'dark' ? (
            <Sun className="w-4 h-4 text-[var(--pub-accent-text)]" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--pub-accent-text)]" aria-hidden="true" />
          ),
        onSelect: () => {
          togglePublicTheme();
          onClose();
        },
      },
      {
        id: 'action-top',
        group: 'Tema & Aksi',
        label: 'Kembali ke Paling Atas',
        meta: 'Scroll Top',
        keywords: 'top atas beranda scroll'.toLowerCase(),
        icon: <ArrowUp className="w-4 h-4 text-[var(--pub-accent-text)]" aria-hidden="true" />,
        onSelect: () => {
          onClose();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      },
    ];

    return [...sectionCommands, ...projectCommands, ...actionCommands];
  }, [visibleSections, visibleProjects, pathname, router, publicTheme, togglePublicTheme, onClose]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.includes(q) ||
        (item.meta && item.meta.toLowerCase().includes(q))
    );
  }, [items, query]);

  const activeIndex =
    filteredItems.length === 0 ? 0 : Math.min(highlightedIndex, filteredItems.length - 1);

  // Focus input & lock scroll while open
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Keyboard navigation inside open palette
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredItems.length === 0
            ? 0
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (e.key === 'Enter') {
        const selected = filteredItems[activeIndex];
        if (selected) {
          e.preventDefault();
          selected.onSelect();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredItems, activeIndex, onClose]);

  if (!isOpen) return null;

  const groups: Array<CommandItem['group']> = [
    'Navigasi Seksi',
    'Studi Kasus Proyek',
    'Tema & Aksi',
  ];

  let runningFlatIdx = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette Navigasi Cepat"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
      />

      {/* Palette Window */}
      <div className="relative z-10 w-full max-w-xl rounded-2xl bg-[var(--pub-surface)] border border-[var(--pub-border-strong)] shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--pub-border)]">
          <Search className="w-4 h-4 text-[var(--pub-accent-text)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightedIndex(0);
            }}
            placeholder="Lompat ke seksi, cari proyek, atau ganti tema..."
            aria-label="Cari perintah atau proyek"
            className="flex-1 bg-transparent text-sm text-[var(--pub-text)] placeholder:text-[var(--pub-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Command Palette"
            className="p-1 rounded-lg text-[var(--pub-text-muted)] hover:text-[var(--pub-text)] hover:bg-[var(--pub-surface-soft)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Command List */}
        <div className="overflow-y-auto p-2 space-y-3">
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center font-mono-tech text-xs text-[var(--pub-text-muted)]">
              Tidak ada hasil untuk &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groups.map((groupName) => {
              const groupItems = filteredItems.filter((item) => item.group === groupName);
              if (groupItems.length === 0) return null;

              return (
                <div key={groupName} className="space-y-1">
                  <div className="px-3 pt-1 pb-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[var(--pub-text-muted)]">
                    {groupName}
                  </div>
                  {groupItems.map((item) => {
                    runningFlatIdx += 1;
                    const itemIdx = runningFlatIdx;
                    const isHighlighted = itemIdx === activeIndex;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setHighlightedIndex(itemIdx)}
                        onClick={item.onSelect}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                          isHighlighted
                            ? 'bg-[var(--pub-accent-soft)] text-[var(--pub-text)] border border-[var(--pub-accent-text)]/30'
                            : 'text-[var(--pub-text-secondary)] hover:bg-[var(--pub-surface-elevated)] border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="shrink-0">{item.icon}</span>
                          <span className="text-sm font-medium text-[var(--pub-text)] truncate">
                            {item.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {item.meta && (
                            <span className="font-mono-tech text-[10px] text-[var(--pub-text-muted)] hidden sm:inline">
                              {item.meta}
                            </span>
                          )}
                          {isHighlighted && (
                            <CornerDownLeft
                              className="w-3.5 h-3.5 text-[var(--pub-accent-text)]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Shortcuts Legend */}
        <div className="px-4 py-2.5 border-t border-[var(--pub-border)] bg-[var(--pub-surface-elevated)] flex items-center justify-between font-mono-tech text-[10px] text-[var(--pub-text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigasi</span>
            <span>↵ Buka</span>
            <span>ESC Tutup</span>
          </div>
          <span>Ink &amp; Signal Palette</span>
        </div>
      </div>
    </div>
  );
}

