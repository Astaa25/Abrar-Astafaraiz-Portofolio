import React, { Suspense } from 'react';
import { getFinanceOverviewData } from '@/lib/finance/queries';
import { OverviewClient } from '@/components/finance/OverviewClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

async function OverviewSection() {
  const data = await getFinanceOverviewData();
  return <OverviewClient data={data} />;
}

export default function FinanceOverviewPage() {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <OverviewSection />
    </Suspense>
  );
}

