import React, { Suspense } from 'react';
import { getFinanceCalendarPageData } from '@/lib/finance/queries';
import { CalendarClient } from '@/components/finance/CalendarClient';
import { FinanceSkeleton } from '@/components/finance/FinanceSkeleton';

interface SearchParamsInput {
  month?: string;
}

async function CalendarSection({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  const resolved = await searchParams;
  const data = await getFinanceCalendarPageData(resolved?.month);
  return <CalendarClient data={data} />;
}

export default function FinanceCalendarPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  return (
    <Suspense fallback={<FinanceSkeleton />}>
      <CalendarSection searchParams={searchParams} />
    </Suspense>
  );
}

