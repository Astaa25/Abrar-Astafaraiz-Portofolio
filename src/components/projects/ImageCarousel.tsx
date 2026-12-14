'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProjectImage } from '@/types/database';
import { SafeImage } from '@/components/ui/SafeImage';

interface ImageCarouselProps {
  images: ProjectImage[];
  title: string;
}

export function ImageCarousel({ images, title }: ImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const validImages =
    images && images.length > 0
      ? images
      : [
          {
            id: 'fallback-1',
            project_id: 'default',
            storage_path: '/images/projects/portfolio-cms-cover.webp',
            alt_text: title,
            sort_order: 1,
            created_at: new Date().toISOString(),
          },
        ];

  const safeIndex = currentIndex < validImages.length ? currentIndex : 0;

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? validImages.length - 1 : prev - 1));
  }, [validImages.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev === validImages.length - 1 ? 0 : prev + 1));
  }, [validImages.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrev, handleNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;
    if (diff > 40) {
      handleNext();
    } else if (diff < -40) {
      handlePrev();
    }
    setTouchStartX(null);
  };

  const currentImage = validImages[safeIndex];

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl bg-[var(--pub-surface-soft)] select-none border border-[var(--pub-border-strong)]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        <SafeImage
          src={currentImage.storage_path}
          alt={currentImage.alt_text || `${title} preview ${safeIndex + 1}`}
          fill
          sizes="(max-width: 1024px) 100vw, 1024px"
          priority={safeIndex === 0}
          fallbackLabel={currentImage.alt_text || title}
          className="object-contain bg-[#0B0B0F] transition-opacity duration-300"
        />

        {currentImage.caption && (
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 text-[#F2F2EE] text-xs font-medium">
            {currentImage.caption}
          </div>
        )}
      </div>

      {validImages.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-xl bg-[#0B0B0F]/75 hover:bg-[#0B0B0F] text-[#F2F2EE] p-2.5 border border-white/15 backdrop-blur-xs transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next image"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl bg-[#0B0B0F]/75 hover:bg-[#0B0B0F] text-[#F2F2EE] p-2.5 border border-white/15 backdrop-blur-xs transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#0B0B0F]/75 backdrop-blur-xs border border-white/15 font-mono-tech text-[11px] text-[#C8FF3D]">
            {String(safeIndex + 1).padStart(2, '0')} / {String(validImages.length).padStart(2, '0')}
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {validImages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Select image ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  safeIndex === idx ? 'w-6 bg-[#C8FF3D]' : 'w-1.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
