'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { SocialAccount } from '@/types';
import { Navbar } from '@/components/Navbar';
import { Composer } from '@/components/Composer';
import { AccountsTab } from '@/components/AccountsTab';
import { HistoryTab } from '@/components/HistoryTab';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'composer' | 'history' | 'accounts'>('composer');
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAccounts = useCallback(async () => {
    try {
      const res = await fetch('/api/accounts');
      const data = await res.json();
      if (data.accounts) {
        setAccounts(data.accounts);
      }
    } catch (err) {
      console.error('Failed to load accounts', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  return (
    <div className="min-h-screen bg-[#090a0f] text-neutral-100 flex flex-col font-sans selection:bg-sky-500/30 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        accounts={accounts}
      />

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {activeTab === 'composer' && (
          <Composer
            accounts={accounts}
            onNavigateToAccounts={() => setActiveTab('accounts')}
          />
        )}

        {activeTab === 'history' && <HistoryTab />}

        {activeTab === 'accounts' && (
          <AccountsTab
            accounts={accounts}
            onRefresh={fetchAccounts}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-900 py-6 text-center text-xs text-neutral-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>SocMe Cross-Poster · Post once to Twitter/X, Bluesky, LinkedIn, and Mastodon</p>
          <p className="text-neutral-600">Local-first &amp; Private · Credentials stored safely on your machine</p>
        </div>
      </footer>
    </div>
  );
}
