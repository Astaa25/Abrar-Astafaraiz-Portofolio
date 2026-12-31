import React from 'react';
import { getFinanceNotificationsData } from '@/lib/finance/queries';
import { NotificationsBellClient } from '@/components/finance/NotificationsBellClient';

export async function NotificationsBellServer() {
  const items = await getFinanceNotificationsData();
  return <NotificationsBellClient items={items} />;
}

