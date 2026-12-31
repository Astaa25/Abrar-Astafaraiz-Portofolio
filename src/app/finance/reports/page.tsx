import React, { Suspense } from 'react';
import { getFinanceReportsPageData } from '@/lib/finance/queries';
import { ReportsClient } from '@/components/finance/ReportsClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

interface SearchParamsInput {
  month?: string;
}

async function ReportsSection({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  const resolved = await searchParams;
  const data = await getFinanceReportsPageData(resolved?.month);
  return <ReportsClient data={data} />;
}

export default function FinanceReportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <ReportsSection searchParams={searchParams} />
    </Suspense>
  );
}

