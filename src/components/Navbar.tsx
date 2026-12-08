'use client';

import React from 'react';
import { Clock, Key, PenLine } from 'lucide-react';
import { SocialAccount } from '@/types';
import type { Tab } from './HomeClient';

const TABS = [
  { id: 'composer', label: 'Compose', Icon: PenLine },
  { id: 'history', label: 'History', Icon: Clock },
  { id: 'accounts', label: 'Accounts', Icon: Key },
] as const;

interface NavbarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  accounts: SocialAccount[];
}

export function Navbar({ activeTab, setActiveTab, accounts }: NavbarProps) {
  const needsAttention = accounts.length === 0 || accounts.some((a) => a.status === 'error');

  return (
    <header className="border-b border-neutral-800 bg-[#090a0f]/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="SocMe" className="hidden sm:block w-9 h-9 rounded-lg object-cover" />
          <span className="font-semibold text-lg tracking-tight hidden sm:block">SocMe</span>
        </div>
        <nav className="flex items-center gap-1" aria-label="Main">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === id
                  ? 'bg-neutral-800 text-white'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden />
              {label}
              {id === 'accounts' && needsAttention && (
                <span className="w-2 h-2 rounded-full bg-amber-400" title="Needs attention" />
              )}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
