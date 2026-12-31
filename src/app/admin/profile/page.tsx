'use client';

import React, { useState, useEffect } from 'react';
import { DataService } from '@/services/data-service';
import { AppearanceSettings, CoverPhotoItem, Profile } from '@/types/database';
import { useToast } from '@/components/feedback/ToastContext';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { Save, User, Sparkles, Image as ImageIcon, Images } from 'lucide-react';

function buildDefaultCoverPhotos(profileImage?: string | null, displayName?: string): CoverPhotoItem[] {
  return [
    {
      id: 'cover-1',
      url: '/images/abrar-cover-1.jpg',
      caption: 'Campus & Organization',
    },
    {
      id: 'cover-2',
      url: profileImage || '/images/abrar-campus.jpeg',
      caption: displayName || 'Abrar Astafaraiz',
    },
    {
      id: 'cover-3',
      url: '/images/abrar-cover-3.jpg',
      caption: 'GenBI · Bank Indonesia',
    },
  ];
}

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [appearance, setAppearance] = useState<AppearanceSettings | null>(null);
  const [coverPhotos, setCoverPhotos] = useState<CoverPhotoItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingCovers, setIsSavingCovers] = useState(false);
  const { success, error } = useToast();

  useEffect(() => {
    async function init() {
      let loadedProfile: Profile | null = null;
      try {
        const res = await fetch('/api/profile', { cache: 'no-store' });
        if (res.ok) {
          const remoteProfile = await res.json();
          if (remoteProfile && remoteProfile.display_name) {
            loadedProfile = remoteProfile;
            setProfile(remoteProfile);
            DataService.updateDraftProfile(remoteProfile);
          }
        }
      } catch (err) {
        console.warn('Failed to fetch from /api/profile directly:', err);
      }

      if (!loadedProfile) {
        const live = await DataService.syncWithServer();
        loadedProfile = live.draft.profile;
        setProfile(loadedProfile);
      }

      // Load appearance settings for 3 Cover Portrait Photos
      let loadedAppearance: AppearanceSettings | null = null;
      try {
        const setRes = await fetch('/api/settings', { cache: 'no-store' });
        if (setRes.ok) {
          const setData = await setRes.json();
          if (setData?.appearance) {
            loadedAppearance = setData.appearance;
          }
        }
      } catch {
        // fallback below
      }

      if (!loadedAppearance) {
        loadedAppearance = DataService.getDraftSettings().appearance;
      }

      setAppearance(loadedAppearance);

      const defaults = buildDefaultCoverPhotos(
        loadedProfile?.profile_image_path,
        loadedProfile?.display_name
      );
      const savedCovers = loadedAppearance?.cover_photos;
      if (Array.isArray(savedCovers) && savedCovers.length > 0) {
        const merged = [0, 1, 2].map((i) => savedCovers[i] || defaults[i]);
        setCoverPhotos(merged);
      } else {
        setCoverPhotos(defaults);
      }
    }
    init();
  }, []);

  if (!profile) return null;

  const persistCoverPhotos = async (nextPhotos: CoverPhotoItem[], silentToast = false) => {
    setIsSavingCovers(true);
    try {
      const baseAppearance: AppearanceSettings =
        appearance || DataService.getDraftSettings().appearance;
      const updatedAppearance: AppearanceSettings = {
        ...baseAppearance,
        cover_photos: nextPhotos,
      };

      const res = await fetch('/api/settings', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appearance: updatedAppearance }),
      });

      if (!res.ok) {
        throw new Error('Gagal menyimpan 3 foto cover ke server');
      }

      setAppearance(updatedAppearance);
      DataService.updateDraftSettings('appearance', updatedAppearance);
      if (!silentToast) {
        success('3 Foto Cover depan berhasil disimpan dan langsung live!');
      }
    } catch (err) {
      console.error('Error saving cover photos:', err);
      error(err instanceof Error ? err.message : 'Gagal menyimpan 3 foto cover.');
    } finally {
      setIsSavingCovers(false);
    }
  };

  const handleCoverPhotoUrlChange = (idx: number, url: string) => {
    const updated = coverPhotos.map((item, i) =>
      i === idx ? { ...item, url } : item
    );
    setCoverPhotos(updated);
    if (url) {
      persistCoverPhotos(updated);
    }
  };

  const handleCoverCaptionChange = (idx: number, caption: string) => {
    setCoverPhotos((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, caption } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || 'Gagal menyimpan profil ke server');
      }

      DataService.updateDraftProfile(profile);
      await persistCoverPhotos(coverPhotos, true);

      success('Perubahan profil & 3 foto cover berhasil disimpan dan langsung live!');
    } catch (err) {
      console.error('Error saving profile:', err);
      error(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpdate = async (url: string) => {
    const updated = { ...profile, profile_image_path: url };
    setProfile(updated);
    if (!url) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan foto ke database');
      DataService.updateDraftProfile(updated);
      success('Foto profil utama berhasil disimpan langsung ke database!');
    } catch (err) {
      console.error('Error auto-saving photo:', err);
      error(err instanceof Error ? err.message : 'Gagal menyimpan foto profil.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[#121212] dark:text-[#F2F2EE]">
          Profil &amp; Tampilan Hero Cover
        </h2>
        <p className="text-xs text-[#5B5954] dark:text-[#8C8C99] mt-1">
          Kelola identitas utama, foto profil, 3 kartu foto bergandeng di halaman cover depan, dan tombol CTA.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Identity Information Box */}
        <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#DCD6C8] dark:border-[#252532]">
            <User className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />
            <h3 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
              Informasi Identitas &amp; Headline
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Lengkap yang Ditampilkan"
              value={profile.display_name}
              onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
              required
            />
            <Input
              label="Tagline Berjalan / Status"
              value={profile.tagline}
              onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
              required
            />
          </div>

          <Input
            label="Headline Profesional"
            value={profile.headline}
            onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
            placeholder="Full-Stack Developer | Web & Software Development"
            required
          />

          <Textarea
            label="Bio Singkat (Hero Section)"
            value={profile.short_bio}
            onChange={(e) => setProfile({ ...profile, short_bio: e.target.value })}
            rows={3}
            required
          />
        </div>

        {/* 3 Cover Portrait Cards Box */}
        <div
          id="cover-photos"
          className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DCD6C8] dark:border-[#252532]">
            <div className="flex items-center gap-2">
              <Images className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />
              <div>
                <h3 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
                  3 Kartu Foto Cover Depan (Interactive Fanned Deck)
                </h3>
                <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">
                  Tiga foto bergandeng di halaman Cover awal yang bisa diklik pengunjung. Kartu #02 tampil paling depan secara default.
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="admin-primary"
              size="sm"
              isLoading={isSavingCovers}
              onClick={() => persistCoverPhotos(coverPhotos)}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              className="text-xs font-display font-bold"
            >
              Simpan 3 Foto Cover
            </Button>
          </div>

          <div className="space-y-5">
            {coverPhotos.map((item, idx) => (
              <div
                key={item.id || idx}
                className="p-4 sm:p-5 rounded-2xl bg-[#F4F1EA] dark:bg-[#0B0B0F] border border-[#DCD6C8] dark:border-[#252532] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-mono-tech text-xs font-bold text-[#2B5400] dark:text-[#C8FF3D]">
                    <span>CARD 0{idx + 1}</span>
                    {idx === 1 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#C8FF3D] text-[#0B0B0F] text-[10px]">
                        Default Front
                      </span>
                    )}
                  </span>
                </div>

                <Input
                  label={`Caption / Label Kartu 0${idx + 1}`}
                  value={item.caption}
                  onChange={(e) => handleCoverCaptionChange(idx, e.target.value)}
                  placeholder="Contoh: Campus & Leadership"
                />

                <ImageUploadField
                  label={`Foto Kartu 0${idx + 1}`}
                  value={item.url || ''}
                  onChange={(url) => handleCoverPhotoUrlChange(idx, url)}
                  folder="profile"
                  helperText="Rasio vertikal/potret (3:4) paling ideal. Foto langsung tersimpan saat diunggah."
                />
              </div>
            ))}
          </div>
        </div>

        {/* Main Profile Avatar Box */}
        <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#DCD6C8] dark:border-[#252532]">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />
              <h3 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
                Foto Profil Utama (Cadangan &amp; Metadata)
              </h3>
            </div>
            {profile.profile_image_path && (
              <span className="font-mono-tech text-[10px] font-bold text-[#166534] dark:text-[#4ADE80] bg-[#DCFCE7] dark:bg-[#142B1E] px-2.5 py-0.5 rounded-full">
                Tersimpan
              </span>
            )}
          </div>

          <ImageUploadField
            label="Foto Profil Utama"
            value={profile.profile_image_path || ''}
            onChange={handlePhotoUpdate}
            folder="profile"
            helperText="Foto utama akun Anda (digunakan sebagai fallback apabila kartu cover kosong)."
          />

          <div className="flex justify-end pt-1">
            <Button
              type="button"
              onClick={() => handlePhotoUpdate(profile.profile_image_path || '')}
              variant="secondary"
              size="sm"
              isLoading={isSaving}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              className="text-xs font-bold"
            >
              Simpan Foto Ini Langsung
            </Button>
          </div>
        </div>

        {/* CTAs Configuration */}
        <div className="rounded-3xl bg-white dark:bg-[#14141B] border border-[#DCD6C8] dark:border-[#252532] p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#DCD6C8] dark:border-[#252532]">
            <Sparkles className="w-5 h-5 text-[#2B5400] dark:text-[#C8FF3D]" />
            <h3 className="font-display font-bold text-sm text-[#121212] dark:text-[#F2F2EE]">
              Tombol Call to Action (CTA) Hero
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Label Tombol Utama"
              value={profile.primary_cta_label}
              onChange={(e) => setProfile({ ...profile, primary_cta_label: e.target.value })}
              required
            />
            <Input
              label="Target Anchor Tombol Utama"
              value={profile.primary_cta_target}
              onChange={(e) => setProfile({ ...profile, primary_cta_target: e.target.value })}
              placeholder="#projects"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Label Tombol Sekunder"
              value={profile.secondary_cta_label}
              onChange={(e) => setProfile({ ...profile, secondary_cta_label: e.target.value })}
              required
            />
            <Input
              label="Target Anchor Tombol Sekunder"
              value={profile.secondary_cta_target}
              onChange={(e) => setProfile({ ...profile, secondary_cta_target: e.target.value })}
              placeholder="#contact"
              required
            />
          </div>
        </div>

        {/* Save CTA */}
        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="admin-primary"
            size="lg"
            isLoading={isSaving}
            leftIcon={<Save className="w-4 h-4" />}
            className="font-display font-bold px-6"
          >
            Simpan Semua Perubahan Profil &amp; Cover
          </Button>
        </div>
      </form>
    </div>
  );
}
