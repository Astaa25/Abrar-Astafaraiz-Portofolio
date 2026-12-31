'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useToast } from '@/components/feedback/ToastContext';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  folder?: string;
  helperText?: string;
  required?: boolean;
  onUploadingChange?: (isUploading: boolean) => void;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  folder = 'uploads',
  helperText,
  required = false,
  onUploadingChange,
}: ImageUploadFieldProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { success, error } = useToast();

  const showError = (msg: string) => {
    setLocalError(msg);
    error(msg);
  };

  const updateUploading = (uploading: boolean) => {
    setIsUploading(uploading);
    onUploadingChange?.(uploading);
  };

  const compressToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result !== 'string') {
          reject(new Error('Hasil pembacaan file kosong.'));
          return;
        }
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          const maxDim = 1200;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          } else {
            resolve(result);
          }
        };
        img.onerror = () => resolve(result);
        img.src = result;
      };
      reader.readAsDataURL(file);
    });

  const handleFile = async (file: File) => {
    setLocalError(null);
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    if (isPdf) {
      showError('File PDF belum bisa diunggah langsung. Silakan ubah/ekspor ke JPG, PNG, atau WebP terlebih dahulu.');
      return;
    }

    const isSvg = /\.svgz?$/i.test(file.name) || file.type.toLowerCase().includes('svg');
    if (isSvg) {
      showError('File SVG tidak diizinkan demi keamanan. Gunakan JPG, PNG, WebP, GIF, atau ICO.');
      return;
    }

    const isImageByExt = /\.(jpe?g|png|webp|gif|ico)$/i.test(file.name);
    if (!file.type.startsWith('image/') && !isImageByExt) {
      showError('Harap pilih file gambar (JPG, PNG, WebP, GIF, ICO).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      showError('Ukuran gambar maksimal 8 MB.');
      return;
    }

    updateUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);

      const res = await fetch('/api/upload', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 413) {
          showError(data.error || 'Unggah foto ditolak oleh server.');
          return;
        }
        throw new Error(data.error || 'Gagal mengunggah foto');
      }

      setFailedSrc(null);
      setLocalError(null);
      onChange(data.storagePath);
      success('Foto berhasil diunggah!');
    } catch (err) {
      console.warn('API upload fallback triggered:', err);
      try {
        const compressedDataUrl = await compressToDataUrl(file);
        setFailedSrc(null);
        setLocalError(null);
        onChange(compressedDataUrl);
        success('Foto berhasil dimuat!');
      } catch {
        showError(err instanceof Error ? err.message : 'Gagal memproses file gambar.');
      }
    } finally {
      updateUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  return (
    <div className="space-y-2 text-left">
      <label className="block text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
        {label} {required && <span className="text-[#C43D4B]">*</span>}
      </label>

      {/* Hidden file input kept outside clickable dropzone to prevent recursive click bubbling */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon,.ico,.png,.jpg,.jpeg,.webp,.gif"
        className="hidden"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          const selectedFile = e.target.files?.[0];
          e.target.value = '';
          if (selectedFile) {
            handleFile(selectedFile);
          }
        }}
      />

      {/* Upload Zone & Preview */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
        {/* Drop zone / button */}
        <div
          role="button"
          tabIndex={0}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => {
            if (!isUploading) {
              fileInputRef.current?.click();
            }
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`sm:col-span-8 border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
            dragActive
              ? 'border-[#2B5400] dark:border-[#C8FF3D] bg-[#C8FF3D]/15'
              : 'border-[#C2BBA9] dark:border-[#2B2B38] hover:border-[#2B5400] dark:hover:border-[#C8FF3D] bg-white dark:bg-[#0F0F15]'
          }`}
        >

          {isUploading ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <Loader2 className="w-6 h-6 text-[#2B5400] dark:text-[#C8FF3D] animate-spin" />
              <span className="text-xs font-semibold text-[#2B5400] dark:text-[#C8FF3D]">Mengunggah foto...</span>
            </div>
          ) : (
            <>
              <div className="w-10 h-10 rounded-xl bg-[#C8FF3D]/25 dark:bg-[#C8FF3D]/15 flex items-center justify-center text-[#2B5400] dark:text-[#C8FF3D]">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#121212] dark:text-[#F2F2EE]">
                  Klik untuk unggah atau seret foto ke sini
                </p>
                <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99] mt-0.5">
                  Mendukung JPG, PNG, WebP, GIF, ICO (Maks. 8MB)
                </p>
              </div>
            </>
          )}
        </div>

        {/* Thumbnail Preview */}
        <div className="sm:col-span-4 relative rounded-2xl border border-[#DCD6C8] dark:border-[#2B2B38] bg-[#F4F1EA] dark:bg-[#0B0B0F] p-2 flex flex-col items-center justify-center min-h-[100px] overflow-hidden group">
          {value ? (
            <>
              {failedSrc === value ? (
                <div className="flex flex-col items-center justify-center text-amber-700 dark:text-amber-300 py-4 px-2 text-center">
                  <ImageIcon className="w-7 h-7 opacity-60 mb-1" />
                  <span className="text-[10px]">Pratinjau gagal dimuat</span>
                </div>
              ) : (
                <img
                  key={value}
                  src={value}
                  alt="Preview"
                  className="w-full h-24 object-contain rounded-xl"
                  onError={() => setFailedSrc(value)}
                />
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFailedSrc(null);
                  onChange('');
                }}
                className="absolute top-2 right-2 p-1 rounded-full bg-red-500 text-white shadow-xs hover:bg-red-600 transition-colors cursor-pointer"
                title="Hapus foto"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-[#8C8980] dark:text-[#8C8C99] py-4">
              <ImageIcon className="w-8 h-8 opacity-40 mb-1" />
              <span className="text-[11px]">Belum ada foto</span>
            </div>
          )}
        </div>
      </div>

      {/* Manual URL input fallback */}
      <div className="pt-1">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Atau tempel URL gambar langsung (contoh: /images/... atau https://...)"
          className="w-full text-xs rounded-xl border border-[#DCD6C8] dark:border-[#2B2B38] bg-white dark:bg-[#14141B] px-3 py-1.5 text-[#121212] dark:text-[#F2F2EE] placeholder:text-[#8C8980] dark:placeholder:text-[#787887] focus:outline-none focus:ring-1 focus:ring-[#2B5400] dark:focus:ring-[#C8FF3D]"
        />
      </div>

      {localError && (
        <p className="text-xs font-medium text-[#C43D4B] dark:text-[#FF8A95]">{localError}</p>
      )}

      {helperText && (
        <p className="text-[11px] text-[#5B5954] dark:text-[#8C8C99]">{helperText}</p>
      )}
    </div>
  );
}
