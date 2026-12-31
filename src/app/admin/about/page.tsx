'use client';

import React, { useState, useEffect } from 'react';
import { DataService } from '@/services/data-service';
import { AboutHighlight, AppearanceSettings, FunFactItem } from '@/types/database';
import { useToast } from '@/components/feedback/ToastContext';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import {
  Save,
  FileText,
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  GraduationCap,
  Terminal,
  Database,
  Cpu,
  Network,
  Layout,
  Server,
  Code2,
  Lightbulb,
} from 'lucide-react';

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

export default function AdminAboutPage() {
  const [aboutContent, setAboutContent] = useState('');
  const [highlights, setHighlights] = useState<AboutHighlight[]>([]);
  const [funFacts, setFunFacts] = useState<FunFactItem[]>([]);
  const [appearance, setAppearance] = useState<AppearanceSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHighlight, setEditingHighlight] = useState<Partial<AboutHighlight> | null>(null);

  const [isFactModalOpen, setIsFactModalOpen] = useState(false);
  const [editingFact, setEditingFact] = useState<Partial<FunFactItem> | null>(null);

  const { success, error } = useToast();

  useEffect(() => {
    async function init() {
      await DataService.syncWithServer();
      const draft = DataService.getDraftContent();
      setAboutContent(draft.profile.about_content || '');

      let remoteSettings = DataService.getDraftSettings();
      try {
        const res = await fetch('/api/settings', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data) remoteSettings = { ...remoteSettings, ...data };
        }
      } catch {
        // fallback to draft settings
      }

      if (remoteSettings.about_highlights && remoteSettings.about_highlights.length > 0) {
        setHighlights(remoteSettings.about_highlights);
      } else {
        setHighlights([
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
        ]);
      }

      setAppearance(remoteSettings.appearance);
      if (
        remoteSettings.appearance?.fun_facts &&
        remoteSettings.appearance.fun_facts.length > 0
      ) {
        setFunFacts(remoteSettings.appearance.fun_facts);
      } else {
        setFunFacts(DEFAULT_FUN_FACTS);
      }
    }
    init();
  }, []);

  const persistFunFacts = async (nextFacts: FunFactItem[], silentToast = false) => {
    const baseAppearance: AppearanceSettings =
      appearance || DataService.getDraftSettings().appearance;
    const updatedAppearance: AppearanceSettings = {
      ...baseAppearance,
      fun_facts: nextFacts,
    };

    const res = await fetch('/api/settings', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appearance: updatedAppearance }),
    });
    if (!res.ok) {
      throw new Error('Gagal menyimpan Fun Facts ke server.');
    }
    setAppearance(updatedAppearance);
    DataService.updateDraftSettings('appearance', updatedAppearance);
    if (!silentToast) {
      success('Fun Facts About Me berhasil disimpan dan langsung live!');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      DataService.updateDraftAbout(aboutContent);
      DataService.updateDraftSettings('about_highlights' as keyof typeof DataService.getDraftSettings, highlights as never);

      // Persist settings (highlights + fun facts)
      const baseAppearance: AppearanceSettings =
        appearance || DataService.getDraftSettings().appearance;
      const updatedAppearance: AppearanceSettings = {
        ...baseAppearance,
        fun_facts: funFacts,
      };
      const setRes = await fetch('/api/settings', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          about_highlights: highlights,
          appearance: updatedAppearance,
        }),
      });
      if (!setRes.ok) {
        throw new Error('Gagal menyimpan pengaturan About ke server.');
      }
      setAppearance(updatedAppearance);
      DataService.updateDraftSettings('appearance', updatedAppearance);

      await DataService.persistToServer();
      success('Konten About, Highlight, & Fun Facts berhasil disimpan dan langsung live!');
    } catch {
      error('Gagal menyimpan konten.');
    } finally {
      setIsSaving(false);
    }
  };

  // Highlight CRUD
  const handleOpenAddHighlight = () => {
    setEditingHighlight({
      id: `ah-${Date.now()}`,
      title: '',
      description: '',
      icon_name: 'GraduationCap',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditHighlight = (item: AboutHighlight) => {
    setEditingHighlight({ ...item });
    setIsModalOpen(true);
  };

  const handleDeleteHighlight = (id: string, title: string) => {
    if (confirm(`Hapus kartu highlight "${title}"?`)) {
      const updated = highlights.filter((h) => h.id !== id);
      setHighlights(updated);
      DataService.updateDraftSettings('about_highlights' as never, updated as never);
      success(`Kartu "${title}" berhasil dihapus.`);
    }
  };

  const handleSaveHighlightModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHighlight?.title || !editingHighlight?.description) {
      error('Judul dan deskripsi kartu wajib diisi.');
      return;
    }

    const exists = highlights.some((h) => h.id === editingHighlight.id);
    const updated = exists
      ? highlights.map((h) =>
          h.id === editingHighlight.id ? (editingHighlight as AboutHighlight) : h
        )
      : [...highlights, editingHighlight as AboutHighlight];

    setHighlights(updated);
    DataService.updateDraftSettings('about_highlights' as never, updated as never);
    setIsModalOpen(false);
    setEditingHighlight(null);
    success('Kartu highlight berhasil disimpan!');
  };

  // Fun Facts CRUD
  const handleOpenAddFact = () => {
    const nextNum = String(funFacts.length + 1).padStart(2, '0');
    setEditingFact({
      id: `ff-${Date.now()}`,
      tag: `${nextNum} · Fun Fact`,
      title: '',
      body: '',
    });
    setIsFactModalOpen(true);
  };

  const handleOpenEditFact = (item: FunFactItem) => {
    setEditingFact({ ...item });
    setIsFactModalOpen(true);
  };

  const handleDeleteFact = async (id: string, title: string) => {
    if (!confirm(`Hapus Fun Fact "${title}"?`)) return;
    const updated = funFacts.filter((f) => f.id !== id);
    setFunFacts(updated);
    try {
      await persistFunFacts(updated);
    } catch {
      error('Gagal menyimpan penghapusan Fun Fact.');
    }
  };

  const handleSaveFactModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFact?.tag || !editingFact?.title || !editingFact?.body) {
      error('Tag, judul, dan isi Fun Fact wajib diisi.');
      return;
    }

    const exists = funFacts.some((f) => f.id === editingFact.id);
    const updated = exists
      ? funFacts.map((f) =>
          f.id === editingFact.id ? (editingFact as FunFactItem) : f
        )
      : [...funFacts, editingFact as FunFactItem];

    setFunFacts(updated);
    setIsFactModalOpen(false);
    setEditingFact(null);
    try {
      await persistFunFacts(updated);
    } catch {
      error('Gagal menyimpan Fun Fact ke server.');
    }
  };

  const getIcon = (iconName?: string) => {
    const cls = 'w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]';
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
      default:
        return <Code2 className={cls} />;
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#121212] dark:text-[#F2F2EE]">
          Manajemen About &amp; Fun Facts
        </h2>
        <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] mt-1">
          Perbarui narasi profil, kartu Fun Facts About Me interaktif, dan kartu highlight kompetensi.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Story Paragraph Box */}
        <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#DCD6C8] dark:border-[#252532]">
            <FileText className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />
            <h3 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
              Paragraf Narasi Profil Utama
            </h3>
          </div>

          <Textarea
            label="Isi Narasi Profil"
            value={aboutContent}
            onChange={(e) => setAboutContent(e.target.value)}
            rows={5}
            helperText="Gunakan kalimat Bahasa Inggris yang jelas dan menggambarkan dedikasi Anda."
            required
          />

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="admin-primary"
              isLoading={isSaving}
              leftIcon={<Save className="w-4 h-4" />}
              className="font-display font-bold"
            >
              Simpan Semua Perubahan About
            </Button>
          </div>
        </div>

        {/* Fun Facts About Me Management */}
        <div
          id="fun-facts"
          className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCD6C8] dark:border-[#252532]">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />
              <div>
                <h3 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
                  Fun Facts About Me (Kartu Interaktif)
                </h3>
                <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
                  Fakta unik tentang Anda yang berganti saat pengunjung klik tombol &ldquo;Next Fact&rdquo;.
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="admin-primary"
              onClick={handleOpenAddFact}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              className="font-display font-bold"
            >
              Tambah Fun Fact
            </Button>
          </div>

          <div className="space-y-3">
            {funFacts.map((fact) => (
              <div
                key={fact.id}
                className="p-4 rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] flex items-start justify-between gap-3 hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-all"
              >
                <div className="space-y-1 min-w-0">
                  <span className="inline-block font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#2B5400] dark:text-[#C8FF3D]">
                    {fact.tag}
                  </span>
                  <h4 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
                    {fact.title}
                  </h4>
                  <p className="text-xs text-[#5B5954] dark:text-[#B7B7C2] leading-relaxed">
                    {fact.body}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenEditFact(fact)}
                    className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#2B5400] dark:hover:text-[#C8FF3D] hover:bg-white dark:hover:bg-[#1C1C26] transition-colors cursor-pointer"
                    title="Edit Fun Fact"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteFact(fact.id, fact.title)}
                    className="p-1.5 rounded-lg text-[#C43D4B] hover:bg-white dark:hover:bg-[#1C1C26] transition-colors cursor-pointer"
                    title="Hapus Fun Fact"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Highlights Grid Management */}
        <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCD6C8] dark:border-[#252532]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />
              <div>
                <h3 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
                  Kartu Highlight / Fokus Profesional
                </h3>
                <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
                  Kartu bento pilar kompetensi di bagian About Me.
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="admin-primary"
              onClick={handleOpenAddHighlight}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              className="font-display font-bold"
            >
              Tambah Kartu
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {highlights.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] flex items-start justify-between gap-3 group hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-all"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] shrink-0">
                    {getIcon(item.icon_name)}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#5B5954] dark:text-[#B7B7C2] mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenEditHighlight(item)}
                    className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#2B5400] dark:hover:text-[#C8FF3D] hover:bg-white dark:hover:bg-[#1C1C26] transition-colors cursor-pointer"
                    title="Edit kartu"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteHighlight(item.id, item.title)}
                    className="p-1.5 rounded-lg text-[#C43D4B] hover:bg-white dark:hover:bg-[#1C1C26] transition-colors cursor-pointer"
                    title="Hapus kartu"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* Fun Fact Edit / Add Modal */}
      {isFactModalOpen && editingFact && (
        <Modal
          isOpen={isFactModalOpen}
          onClose={() => setIsFactModalOpen(false)}
          title={editingFact.title ? 'Edit Fun Fact' : 'Tambah Fun Fact Baru'}
        >
          <form onSubmit={handleSaveFactModal} className="space-y-4">
            <Input
              label="Tag Label (Contoh: 01 · Builder Habit)"
              value={editingFact.tag || ''}
              onChange={(e) => setEditingFact({ ...editingFact, tag: e.target.value })}
              required
            />
            <Input
              label="Judul Fun Fact"
              value={editingFact.title || ''}
              onChange={(e) => setEditingFact({ ...editingFact, title: e.target.value })}
              required
            />
            <Textarea
              label="Cerita / Penjelasan Singkat"
              value={editingFact.body || ''}
              onChange={(e) => setEditingFact({ ...editingFact, body: e.target.value })}
              rows={3}
              required
            />
            <div className="flex justify-end gap-3 pt-3">
              <Button type="button" variant="secondary" onClick={() => setIsFactModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="admin-primary" className="font-display font-bold">
                Simpan Fun Fact
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Highlight Edit / Add Modal */}
      {isModalOpen && editingHighlight && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingHighlight.title ? 'Edit Kartu Highlight' : 'Tambah Kartu Highlight Baru'}
        >
          <form onSubmit={handleSaveHighlightModal} className="space-y-4">
            <Input
              label="Judul Kartu"
              value={editingHighlight.title || ''}
              onChange={(e) =>
                setEditingHighlight({ ...editingHighlight, title: e.target.value })
              }
              required
            />

            <Textarea
              label="Deskripsi Ringkas"
              value={editingHighlight.description || ''}
              onChange={(e) =>
                setEditingHighlight({ ...editingHighlight, description: e.target.value })
              }
              rows={3}
              required
            />

            <div className="w-full space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
                Pilih Ikon Kartu
              </label>
              <select
                value={editingHighlight.icon_name || 'GraduationCap'}
                onChange={(e) =>
                  setEditingHighlight({ ...editingHighlight, icon_name: e.target.value })
                }
                className="block w-full rounded-xl border border-[#DCD6C8] bg-white px-3.5 py-2.5 text-sm text-[#121212] focus:border-[#2B5400] focus:outline-none dark:border-[#2B2B38] dark:bg-[#14141B] dark:text-[#F2F2EE] dark:focus:border-[#C8FF3D]"
              >
                <option value="GraduationCap">GraduationCap</option>
                <option value="Terminal">Terminal</option>
                <option value="Database">Database</option>
                <option value="Sparkles">Sparkles</option>
                <option value="Cpu">Cpu</option>
                <option value="Network">Network</option>
                <option value="Layout">Layout</option>
                <option value="Server">Server</option>
              </select>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="admin-primary" className="font-display font-bold">
                Simpan Kartu
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
