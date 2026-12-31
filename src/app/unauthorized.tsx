import React from 'react';
import { ErrorStatePage } from '@/components/feedback/ErrorStatePage';

export default function UnauthorizedPage() {
  return <ErrorStatePage code={401} />;
}

