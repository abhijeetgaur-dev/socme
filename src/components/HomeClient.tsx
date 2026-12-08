'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PlatformId, SocialAccount } from '@/types';
import { Navbar } from './Navbar';
import { Composer } from './Composer';
import { AccountsTab, Notice } from './AccountsTab';
import { HistoryTab } from './HistoryTab';

export type Tab = 'composer' | 'history' | 'accounts';

interface HomeClientProps {
  initialAccounts: SocialAccount[];
  initialTab: Tab;
  notice: Notice | null;
}

export function HomeClient({ initialAccounts, initialTab, notice }: HomeClientProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [setupPlatform, setSetupPlatform] = useState<PlatformId>('linkedin');
  const [accounts, setAccounts] = useState(initialAccounts);

  const refreshAccounts = useCallback(async () => {
    const res = await fetch('/api/accounts');
    const data = await res.json();
    if (data.accounts) setAccounts(data.accounts);
  }, []);

  // Drop ?error= / ?connected= so a reload does not show an old message.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', '/');
  }, []);

  return (
    <div className="min-h-screen flex flex-col selection:bg-sky-500/30">
      <Navbar activeTab={tab} setActiveTab={setTab} accounts={accounts} />
      <main className="flex-1 pb-16">
        {/* Hidden rather than unmounted, so switching tabs keeps the draft. */}
        <div hidden={tab !== 'composer'}>
          <Composer
            accounts={accounts}
            onSetup={(platform) => {
              setSetupPlatform(platform);
              setTab('accounts');
            }}
          />
        </div>
        {tab === 'history' && <HistoryTab />}
        {tab === 'accounts' && (
          <AccountsTab
            accounts={accounts}
            initialPlatform={setupPlatform}
            initialNotice={notice}
            onRefresh={refreshAccounts}
          />
        )}
      </main>
    </div>
  );
}
