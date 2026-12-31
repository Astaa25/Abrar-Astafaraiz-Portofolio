'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/ToastContext';
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from '@/lib/finance/actions';
import type { CategoryKind, FinanceCategoryRow } from '@/types/finance';

export const CATEGORY_COLORS = [
  '#D97706',
  '#B45309',
  '#0284C7',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#DC2626',
  '#0D9488',
  '#15803D',
  '#2B5400',
  '#57534E',
];

const EXPENSE_SUGGESTIONS: Array<{ name: string; color: string }> = [
  { name: 'Laundry', color: '#0284C7' },
  { name: 'Jajan / Ngopi', color: '#B45309' },
  { name: 'Kos / Kontrakan', color: '#7C3AED' },
  { name: 'Bensin & Parkir', color: '#2563EB' },
  { name: 'Langganan Digital', color: '#0D9488' },
  { name: 'Skincare & Perawatan', color: '#DB2777' },
  { name: 'Olahraga', color: '#15803D' },
  { name: 'Sedekah & Sosial', color: '#2B5400' },
];

const INCOME_SUGGESTIONS: Array<{ name: string; color: string }> = [
  { name: 'Bonus', color: '#15803D' },
  { name: 'Bagi Hasil / Bunga', color: '#0D9488' },
  { name: 'Jual Barang', color: '#2563EB' },
  { name: 'Komisi / Honor', color: '#2B5400' },
];

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: FinanceCategoryRow[];
  initialKind?: CategoryKind;
}

export function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  initialKind = 'expense',
}: CategoryManagerModalProps) {
  const { success, error } = useToast();
  const [isPending, startTransition] = useTransition();

  const [kind, setKind] = useState<CategoryKind>(initialKind);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(
    initialKind === 'income' ? '#15803D' : '#0284C7'
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#2B5400');

  const filteredActive = useMemo(
    () => categories.filter((c) => c.kind === kind && !c.is_archived),
    [categories, kind]
  );

  const filteredArchived = useMemo(
    () => categories.filter((c) => c.kind === kind && c.is_archived),
    [categories, kind]
  );

  const availableSuggestions = useMemo(() => {
    const existingNames = new Set(
      categories
        .filter((c) => c.kind === kind)
        .map((c) => c.name.trim().toLowerCase())
    );
    const list = kind === 'expense' ? EXPENSE_SUGGESTIONS : INCOME_SUGGESTIONS;
    return list.filter((s) => !existingNames.has(s.name.toLowerCase()));
  }, [categories, kind]);

  const handleCreate = (customName?: string, customColor?: string) => {
    const targetName = (customName ?? newName).trim();
    const targetColor = customColor ?? newColor;
    if (!targetName) {
      error('Masukkan nama kategori baru.');
      return;
    }

    startTransition(async () => {
      const res = await createCategoryAction({
        name: targetName,
        kind,
        color: targetColor,
        icon: 'Tag',
      });
      if (!res.ok) {
        error(res.error || 'Gagal menambah kategori.');
        return;
      }
      if (!customName) {
        setNewName('');
      }
      success(`Kategori "${targetName}" berhasil ditambahkan.`);
    });
  };

  const startEditing = (cat: FinanceCategoryRow) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditColor(cat.color);
  };

  const handleSaveEdit = (catId: string) => {
    if (!editName.trim()) {
      error('Nama kategori tidak boleh kosong.');
      return;
    }
    startTransition(async () => {
      const res = await updateCategoryAction({
        id: catId,
        name: editName.trim(),
        color: editColor,
      });
      if (!res.ok) {
        error(res.error || 'Gagal memperbarui kategori.');
        return;
      }
      setEditingId(null);
      success('Kategori diperbarui.');
    });
  };

  const handleToggleArchive = (cat: FinanceCategoryRow) => {
    startTransition(async () => {
      const res = await updateCategoryAction({
        id: cat.id,
        name: cat.name,
        color: cat.color,
        is_archived: !cat.is_archived,
      });
      if (!res.ok) {
        error(res.error || 'Gagal mengubah status kategori.');
        return;
      }
      success(cat.is_archived ? 'Kategori diaktifkan kembali.' : 'Kategori diarsipkan.');
    });
  };

  const handleDelete = (cat: FinanceCategoryRow) => {
    if (!confirm(`Hapus kategori "${cat.name}" secara permanen?`)) return;
    startTransition(async () => {
      const res = await deleteCategoryAction({ id: cat.id });
      if (!res.ok) {
        error(res.error || 'Gagal menghapus kategori.');
        return;
      }
      success(`Kategori "${cat.name}" dihapus.`);
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Kelola & Sesuaikan Kategori"
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* Kind Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532]">
          <button
            type="button"
            onClick={() => {
              setKind('expense');
              setNewColor('#0284C7');
              setEditingId(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
              kind === 'expense'
                ? 'bg-[#C43D4B] text-white'
                : 'text-[#5B5954] dark:text-[#B7B7C2]'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Kategori Pengeluaran</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setKind('income');
              setNewColor('#15803D');
              setEditingId(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
              kind === 'income'
                ? 'bg-[#15803D] text-white'
                : 'text-[#5B5954] dark:text-[#B7B7C2]'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Kategori Pemasukan</span>
          </button>
        </div>

        {/* Create New Category Card */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCreate();
          }}
          className="rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] p-3.5 space-y-3"
        >
          <span className="block text-[11px] font-mono-tech uppercase tracking-wider font-bold text-[#5B5954] dark:text-[#8C8C99]">
            Tambah Kategori {kind === 'expense' ? 'Pengeluaran' : 'Pemasukan'} Baru
          </span>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={60}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={
                kind === 'expense'
                  ? 'Mis. Laundry, Jajan / Ngopi, Kos, Skincare...'
                  : 'Mis. Bonus Proyek, Dividen...'
              }
              className="flex-1 rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3.5 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
            />
            <Button
              type="submit"
              variant="admin-primary"
              size="sm"
              isLoading={isPending}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              className="font-bold shrink-0"
            >
              Tambah
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#5B5954] dark:text-[#8C8C99] mr-1">
              Warna:
            </span>
            {CATEGORY_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setNewColor(hex)}
                aria-label={`Pilih warna ${hex}`}
                className={`w-6 h-6 rounded-full border-2 transition-transform motion-reduce:transition-none cursor-pointer ${
                  newColor === hex
                    ? 'border-[#121212] dark:border-[#C8FF3D] scale-110'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          {availableSuggestions.length > 0 && (
            <div className="pt-1">
              <span className="block text-[10px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99] mb-1.5">
                 Rekomendasi Cepat (1 Ketuk Langsung Masuk):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {availableSuggestions.map((sug) => (
                  <button
                    key={sug.name}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleCreate(sug.name, sug.color)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2C2C3A] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] transition-colors motion-reduce:transition-none cursor-pointer"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: sug.color }}
                    />
                    <span>+ {sug.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Active Categories List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">
              Daftar Kategori Aktif ({filteredActive.length})
            </span>
            <span className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
              Klik ikon pensil untuk ubah nama/warna
            </span>
          </div>

          <ul className="divide-y divide-[#EAE5D9] dark:divide-[#22222E] rounded-2xl border border-[#DCD6C8] dark:border-[#252532] bg-white dark:bg-[#14141B] max-h-64 overflow-y-auto">
            {filteredActive.map((cat) => {
              const isEditing = editingId === cat.id;

              if (isEditing) {
                return (
                  <li key={cat.id} className="p-3 space-y-2.5 bg-[#F4F1EA]/60 dark:bg-[#1C1C26]/60">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={60}
                        autoFocus
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 rounded-xl border border-[#DCD6C8] dark:border-[#2C2C3A] bg-white dark:bg-[#14141B] px-3 py-1.5 text-xs font-semibold"
                      />
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSaveEdit(cat.id)}
                        aria-label="Simpan perubahan kategori"
                        className="p-1.5 rounded-lg bg-[#C8FF3D] text-[#0B0B0F] font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Batal ubah"
                        className="p-1.5 rounded-lg text-[#5B5954] hover:bg-[#EAE5D9] dark:hover:bg-[#252532] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORY_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setEditColor(hex)}
                          className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                            editColor === hex
                              ? 'border-[#121212] dark:border-[#C8FF3D] scale-110'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </li>
                );
              }

              return (
                <li
                  key={cat.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-xs font-bold truncate">{cat.name}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => startEditing(cat)}
                      aria-label={`Ubah kategori ${cat.name}`}
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleArchive(cat)}
                      aria-label={`Arsipkan kategori ${cat.name}`}
                      title="Arsipkan kategori"
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#121212] hover:bg-[#EAE5D9] dark:text-[#8C8C99] dark:hover:text-[#F2F2EE] dark:hover:bg-[#252532] cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(cat)}
                      aria-label={`Hapus kategori ${cat.name}`}
                      className="p-1.5 rounded-lg text-[#5B5954] hover:text-[#C43D4B] hover:bg-[#FEE2E2] dark:text-[#8C8C99] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3B1820] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Archived Categories */}
        {filteredArchived.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono-tech uppercase text-[#5B5954] dark:text-[#8C8C99] font-bold">
              Diarsipkan ({filteredArchived.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {filteredArchived.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggleArchive(cat)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#2C2C3A] opacity-80 hover:opacity-100 cursor-pointer"
                >
                  <ArchiveRestore className="w-3 h-3 text-[#2B5400] dark:text-[#C8FF3D]" />
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

