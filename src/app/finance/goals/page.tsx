import React, { Suspense } from 'react';
import { getFinanceGoalsPageData } from '@/lib/finance/queries';
import { GoalsClient } from '@/components/finance/GoalsClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

async function GoalsSection() {
  const data = await getFinanceGoalsPageData();
  return <GoalsClient data={data} />;
}

export default function FinanceGoalsPage() {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <GoalsSection />
    </Suspense>
  );
}

