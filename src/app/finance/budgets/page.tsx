import React, { Suspense } from 'react';
import { getFinanceBudgetsPageData } from '@/lib/finance/queries';
import { BudgetsClient } from '@/components/finance/BudgetsClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

interface SearchParamsInput {
  month?: string;
}

async function BudgetsSection({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  const resolved = await searchParams;
  const data = await getFinanceBudgetsPageData(resolved?.month);
  return <BudgetsClient data={data} />;
}

export default function FinanceBudgetsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <BudgetsSection searchParams={searchParams} />
    </Suspense>
  );
}

