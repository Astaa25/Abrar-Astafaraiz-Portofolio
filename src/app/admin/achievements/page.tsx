'use client';

import React, { useState, useEffect } from 'react';
import { DataService } from '@/services/data-service';
import { Achievement } from '@/types/database';
import { useToast } from '@/components/feedback/ToastContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Switch } from '@/components/ui/Switch';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  Plus,
  Edit2,
  Trash2,
  Award,
  ExternalLink,
  Calendar,
  ImageIcon,
  EyeOff,
  Upload,
} from 'lucide-react';

export default function AdminAchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Achievement> | null>(null);

  const { success, error } = useToast();

  const loadAchievementsFromLocal = () => {
    setAchievements(DataService.getDraftAchievements());
  };

  useEffect(() => {
    let active = true;
    async function init() {
      setIsLoading(true);
      try {
        const res = await fetch('/api/achievements', {
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.achievements)) {
            DataService.replaceLocalAchievements(data.achievements);
            if (active) {
              setAchievements(DataService.getDraftAchievements());
              setIsLoading(false);
            }
            return;
          }
        }
      } catch (err) {
        console.warn('Direct /api/achievements fetch failed, falling back to syncWithServer:', err);
      }

      await DataService.syncWithServer();
      if (active) {
        loadAchievementsFromLocal();
        setIsLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleOpenAdd = () => {
    setIsUploadingImage(false);
    setEditing({
      title: '',
      organizer: '',
      achievement_date: new Date().getFullYear().toString(),
      description: '',
      image_path: '',
      category: 'Award',
      verification_url: '',
      sort_order: achievements.length + 1,
      is_visible: true,
      publication_status: 'published',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: Achievement) => {
    setIsUploadingImage(false);
    setEditing({
      ...item,
      image_path: item.image_path || '',
      verification_url: item.verification_url || '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`Hapus sertifikat "${title}" dari portofolio?`)) {
      try {
        setIsSaving(true);
        const res = await fetch(`/api/achievements?id=${encodeURIComponent(id)}`, {
          method: 'DELETE',
          credentials: 'same-origin',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Gagal menghapus sertifikat di server.');
        }

        DataService.deleteDraftAchievement(id, { skipRemoteSync: true });
        if (data.supabaseDeleted) {
          success(`Sertifikat "${title}" berhasil dihapus dari Supabase dan portofolio.`);
        } else {
          success(`Sertifikat "${title}" berhasil dihapus.`);
        }
        loadAchievementsFromLocal();
      } catch (err) {
        error(err instanceof Error ? err.message : 'Gagal menghapus sertifikat.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingImage) {
      error('Harap tunggu hingga proses unggah foto selesai.');
      return;
    }
    if (!editing?.title?.trim() || !editing?.organizer?.trim()) {
      error('Judul dan penyelenggara sertifikat wajib diisi.');
      return;
    }

    const payload = {
      id: editing.id,
      title: editing.title.trim(),
      organizer: editing.organizer.trim(),
      achievement_date: editing.achievement_date?.trim() || new Date().getFullYear().toString(),
      description: editing.description?.trim() || '',
      image_path: editing.image_path?.trim() || null,
      category: editing.category || 'Award',
      verification_url: editing.verification_url?.trim() || null,
      sort_order: Number(editing.sort_order) || 1,
      is_visible: editing.is_visible !== undefined ? editing.is_visible : true,
      publication_status: editing.publication_status || 'published',
    };

    try {
      setIsSaving(true);
      const res = await fetch('/api/achievements', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan sertifikat ke server.');
      }

      const savedItem: Achievement = data.achievement || payload;
      DataService.saveDraftAchievement(savedItem, { skipRemoteSync: true });

      if (data.supabaseSaved) {
        success('Sertifikat & foto berhasil disimpan dan langsung live di Supabase!');
      } else {
        success('Sertifikat berhasil disimpan secara lokal.');
      }
      setIsModalOpen(false);
      setEditing(null);
      loadAchievementsFromLocal();
    } catch (err) {
      error(err instanceof Error ? err.message : 'Gagal menyimpan sertifikat.');
    } finally {
      setIsSaving(false);
    }
  };

  const missingPhotoCount = achievements.filter((a) => !a.image_path).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#121212] dark:text-[#F2F2EE]">
            Sertifikat & Pencapaian
          </h2>
          <p className="text-xs text-[#5B5954] dark:text-[#9898A6] mt-1">
            Kelola lisensi keahlian, sertifikasi kompetensi, dan penghargaan kompetisi beserta foto piagamnya.
          </p>
        </div>

        <Button
          variant="admin-primary"
          onClick={handleOpenAdd}
          leftIcon={<Plus className="w-4 h-4" />}
          className="font-bold self-start sm:self-auto"
        >
          Tambah Sertifikat Baru
        </Button>
      </div>

      {/* Info Banner if any certificates still need photos */}
      {!isLoading && missingPhotoCount > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <Upload className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>{missingPhotoCount} dari {achievements.length} sertifikat</strong> belum memiliki foto piagam. Klik tombol <strong>Edit</strong> pada baris yang ditandai untuk langsung mengunggah fotonya.
            </span>
          </div>
        </div>
      )}

      {/* Achievements Table */}
      <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#2B2B38] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F4F1EA] dark:bg-[#0F0F15] text-[#5B5954] dark:text-[#9898A6]">
                <th className="py-3.5 px-4 font-semibold w-12 text-center">#</th>
                <th className="py-3.5 px-4 font-semibold w-28">Foto</th>
                <th className="py-3.5 px-4 font-semibold">Judul Sertifikat</th>
                <th className="py-3.5 px-4 font-semibold">Penyelenggara</th>
                <th className="py-3.5 px-4 font-semibold">Tanggal</th>
                <th className="py-3.5 px-4 font-semibold">Kategori</th>
                <th className="py-3.5 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCD6C8]/70 dark:divide-[#2B2B38]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#5B5954] dark:text-[#9898A6]">
                    Memuat data sertifikat...
                  </td>
                </tr>
              ) : achievements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#5B5954] dark:text-[#9898A6]">
                    Belum ada sertifikat. Klik &quot;Tambah Sertifikat Baru&quot; untuk menambahkan.
                  </td>
                </tr>
              ) : (
                achievements.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[#F4F1EA]/60 dark:hover:bg-[#1C1C26]/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 text-center font-mono-tech text-xs text-[#5B5954] dark:text-[#9898A6]">
                      {item.sort_order || idx + 1}
                    </td>

                    {/* Thumbnail Preview */}
                    <td className="py-3.5 px-4">
                      {item.image_path ? (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          title="Klik untuk ganti foto"
                          className="relative block w-20 h-12 rounded-lg overflow-hidden border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F4F1EA] dark:bg-[#0B0B0F] hover:ring-2 hover:ring-[#2B5400] dark:hover:ring-[#C8FF3D] transition-all cursor-pointer"
                        >
                          <SafeImage
                            src={item.image_path}
                            alt={item.title}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          title="Klik untuk unggah foto sertifikat"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-semibold hover:bg-amber-500/20 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Upload</span>
                        </button>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-bold text-[#121212] dark:text-[#F2F2EE] max-w-xs">
                      <div className="flex items-start gap-2">
                        <div className="p-1.5 rounded-lg bg-[#C8FF3D]/25 dark:bg-[#C8FF3D]/15 text-[#2B5400] dark:text-[#C8FF3D] shrink-0 mt-0.5">
                          <Award className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="line-clamp-2">{item.title}</span>
                            {item.is_visible === false && (
                              <span
                                title="Disembunyikan dari halaman publik"
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-[10px] font-medium text-neutral-600 dark:text-neutral-400 shrink-0"
                              >
                                <EyeOff className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          {item.verification_url && (
                            <a
                              href={item.verification_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2B5400] dark:text-[#C8FF3D] hover:underline mt-0.5"
                            >
                              <span>Link Verifikasi</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-[#5B5954] dark:text-[#C0C0CC] max-w-[180px]">
                      <span className="line-clamp-2">{item.organizer}</span>
                    </td>

                    <td className="py-3.5 px-4 text-[#5B5954] dark:text-[#C0C0CC] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <Calendar className="w-3.5 h-3.5 opacity-70" />
                        <span>{item.achievement_date}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge variant={item.category === 'Award' ? 'mint' : 'violet'}>
                        {item.category}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          disabled={isSaving}
                          aria-label={`Edit ${item.title}`}
                          className="p-2 rounded-lg text-[#5B5954] hover:text-[#2B5400] hover:bg-[#EAE5D9] dark:text-[#B7B7C2] dark:hover:text-[#C8FF3D] dark:hover:bg-[#1C1C26] transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.title)}
                          disabled={isSaving}
                          aria-label={`Hapus ${item.title}`}
                          className="p-2 rounded-lg text-[#C43D4B] hover:bg-[#FFE5E8] dark:hover:bg-[#492831] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && editing && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => !isSaving && !isUploadingImage && setIsModalOpen(false)}
          title={editing.id ? 'Edit Sertifikat & Foto Piagam' : 'Tambah Sertifikat Baru'}
          maxWidth="2xl"
        >
          <form onSubmit={handleSaveModal} className="space-y-4">
            {/* Certificate Image Upload */}
            <ImageUploadField
              label="Foto Sertifikat / Piagam"
              value={editing.image_path || ''}
              onChange={(val) => setEditing((prev) => (prev ? { ...prev, image_path: val } : prev))}
              onUploadingChange={setIsUploadingImage}
              folder="achievements"
              helperText="Unggah file gambar (JPG, PNG, WebP) maks. 8MB. Foto otomatis tersimpan ke Supabase Storage."
            />

            <Input
              label="Judul Sertifikat / Penghargaan"
              value={editing.title || ''}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              placeholder="Contoh: Gold Medalist (Grade A+) — Mathematics (OPN 2023)"
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Penyelenggara / Institusi"
                value={editing.organizer || ''}
                onChange={(e) => setEditing({ ...editing, organizer: e.target.value })}
                placeholder="Contoh: Braindicator Indonesia"
                required
              />
              <Input
                label="Bulan / Tahun"
                value={editing.achievement_date || ''}
                onChange={(e) => setEditing({ ...editing, achievement_date: e.target.value })}
                placeholder="Contoh: September 2023"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="w-full space-y-1.5 text-left">
                <label className="block text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
                  Kategori
                </label>
                <select
                  value={editing.category || 'Award'}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="block w-full rounded-xl border border-[#DCD6C8] bg-white px-3.5 py-2.5 text-sm text-[#121212] focus:border-[#2B5400] focus:outline-none dark:border-[#2B2B38] dark:bg-[#0F0F15] dark:text-[#F2F2EE] dark:focus:border-[#C8FF3D]"
                >
                  <option value="Award">Award / Kejuaraan</option>
                  <option value="Certificate">Certificate</option>
                  <option value="Certification">Certification</option>
                  <option value="Workshop">Workshop / Pelatihan</option>
                </select>
              </div>

              <Input
                label="Urutan Tampil (Sort Order)"
                type="number"
                min={1}
                value={editing.sort_order ?? 1}
                onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })}
              />
            </div>

            <Textarea
              label="Deskripsi Sertifikat / Prestasi"
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              rows={3}
              required
            />

            <Input
              label="Link Verifikasi Kredensial (Opsional)"
              value={editing.verification_url || ''}
              onChange={(e) => setEditing({ ...editing, verification_url: e.target.value })}
              placeholder="https://credential.net/..."
            />

            <div className="rounded-xl border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F4F1EA]/60 dark:bg-[#0F0F15] px-4 py-3">
              <Switch
                checked={editing.is_visible !== false}
                onChange={(val) => setEditing({ ...editing, is_visible: val })}
                label="Tampilkan di halaman publik"
                description="Nonaktifkan jika ingin menyembunyikan sertifikat ini sementara dari portofolio."
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#DCD6C8] dark:border-[#2B2B38]">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsModalOpen(false)}
                disabled={isSaving || isUploadingImage}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="admin-primary"
                isLoading={isSaving}
                disabled={isUploadingImage}
              >
                {isUploadingImage ? 'Mengunggah Foto...' : 'Simpan Sertifikat'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
