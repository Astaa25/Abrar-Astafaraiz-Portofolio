import React, { Suspense } from 'react';
import { getFinanceWalletsData } from '@/lib/finance/queries';
import { WalletsClient } from '@/components/finance/WalletsClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

async function WalletsSection() {
  const data = await getFinanceWalletsData();
  return <WalletsClient data={data} />;
}

export default function FinanceWalletsPage() {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <WalletsSection />
    </Suspense>
  );
}

