import React, { Suspense } from 'react';
import { getFinanceAllocationPageData } from '@/lib/finance/queries';
import { AllocationClient } from '@/components/finance/AllocationClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

async function AllocationSection() {
  const data = await getFinanceAllocationPageData();
  return <AllocationClient data={data} />;
}

export default function FinanceAllocationPage() {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <AllocationSection />
    </Suspense>
  );
}

