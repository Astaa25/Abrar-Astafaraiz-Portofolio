'use client';

import React from 'react';
import { ErrorStatePage } from '@/components/feedback/ErrorStatePage';

export default function AdminErrorPage({
  error,
  retry,
  reset,
}: {
  error: unknown;
  retry?: () => void;
  reset?: () => void;
}) {
  const digest =
    error && typeof error === 'object' && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : undefined;

  const handleRecover = () => {
    if (typeof retry === 'function') {
      retry();
    } else if (typeof reset === 'function') {
      reset();
    }
  };

  return (
    <ErrorStatePage
      code={500}
      compact
      digest={digest}
      fallbackHref="/admin"
      fallbackLabel="Overview CMS"
      onRetry={handleRecover}
    />
  );
}

