import React from 'react';
import { ErrorStatePage } from '@/components/feedback/ErrorStatePage';

export default function ForbiddenPage() {
  return <ErrorStatePage code={403} />;
}

