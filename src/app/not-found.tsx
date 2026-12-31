import React from 'react';
import { ErrorStatePage } from '@/components/feedback/ErrorStatePage';

export default function NotFoundPage() {
  return <ErrorStatePage code={404} />;
}

