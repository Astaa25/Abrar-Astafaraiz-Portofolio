import React, { Suspense } from 'react';
import { getFinanceTransactionsPageData } from '@/lib/finance/queries';
import { TransactionsClient } from '@/components/finance/TransactionsClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

interface SearchParamsInput {
  month?: string;
  type?: string;
  wallet?: string;
  q?: string;
}

async function TransactionsSection({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  const resolved = await searchParams;
  const data = await getFinanceTransactionsPageData(resolved);
  return <TransactionsClient data={data} />;
}

export default function FinanceTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <TransactionsSection searchParams={searchParams} />
    </Suspense>
  );
}

