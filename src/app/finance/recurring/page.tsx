import React, { Suspense } from 'react';
import { getFinanceRecurringPageData } from '@/lib/finance/queries';
import { RecurringClient } from '@/components/finance/RecurringClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

async function RecurringSection() {
  const data = await getFinanceRecurringPageData();
  return <RecurringClient data={data} />;
}

export default function FinanceRecurringPage() {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <RecurringSection />
    </Suspense>
  );
}

