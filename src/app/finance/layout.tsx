import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { FinanceShell } from '@/components/finance/FinanceShell';
import { NotificationsBellServer } from '@/components/finance/NotificationsBellServer';

export const metadata: Metadata = {
  title: 'Personal Finance | Private Ledger',
  description: 'Private personal finance ledger.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function FinanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F1EA] dark:bg-[#0B0B0F]" aria-busy="true" />
      }
    >
      <FinanceShell
        notificationSlot={
          <Suspense fallback={<span className="w-8 h-8 inline-block" aria-hidden="true" />}>
            <NotificationsBellServer />
          </Suspense>
        }
      >
        {children}
      </FinanceShell>
    </Suspense>
  );
}
