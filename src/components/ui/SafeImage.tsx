'use client';

import React, { useState } from 'react';
import Image, { ImageProps } from 'next/image';
import { Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface SafeImageProps extends Omit<ImageProps, 'src' | 'alt'> {
  src?: string | null;
  alt: string;
  fallbackLabel?: string;
  fallbackClassName?: string;
}

function isOptimizableSource(src: string): boolean {
  if (src.startsWith('/')) return true;
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && url.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

export function SafeImage({
  src,
  alt,
  fallbackLabel,
  fallbackClassName,
  className,
  unoptimized,
  ...rest
}: SafeImageProps) {
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const hasError = Boolean(src && errorSrc === src);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center w-full h-full bg-[var(--pub-surface-soft)] text-[var(--pub-text-muted)] p-4 text-center',
          fallbackClassName
        )}
      >
        <ImageIcon className="w-7 h-7 opacity-60 mb-1.5" aria-hidden="true" />
        <span className="font-mono-tech text-[11px] line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  const shouldSkipOptimization =
    unoptimized ?? (src.startsWith('data:') || !isOptimizableSource(src));

  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      unoptimized={shouldSkipOptimization}
      onError={() => setErrorSrc(src)}
      {...rest}
    />
  );
}

