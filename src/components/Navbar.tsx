'use client';

import React from 'react';
import { Share2, PenLine, Clock, Key, CheckCircle2, AlertCircle } from 'lucide-react';
import { SocialAccount, PLATFORMS } from '@/types';

interface NavbarProps {
  activeTab: 'composer' | 'history' | 'accounts';
  setActiveTab: (tab: 'composer' | 'history' | 'accounts') => void;
  accounts: SocialAccount[];
}

export function Navbar({ activeTab, setActiveTab, accounts }: NavbarProps) {
  const connectedCount = accounts.filter((a) => a.status === 'connected').length;

  return (
    <header className="border-b border-neutral-800 bg-neutral-950/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo & Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-sky-500/20 border border-neutral-800/80 bg-neutral-900 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="SocMe Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white">SocMe</span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                Cross-Poster
              </span>
            </div>
            <p className="text-xs text-neutral-400 hidden sm:block">
              One-click multi-network publisher
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex items-center gap-1 sm:gap-2 bg-neutral-900/90 p-1 rounded-xl border border-neutral-800">
          <button
            onClick={() => setActiveTab('composer')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'composer'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
            }`}
          >
            <PenLine className="w-4 h-4" />
            <span>Composer</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'history'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>History</span>
          </button>

          <button
            onClick={() => setActiveTab('accounts')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all relative ${
              activeTab === 'accounts'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Accounts</span>
            {connectedCount > 0 ? (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-amber-500" />
            )}
          </button>
        </nav>

        {/* Status preview on header right */}
        <div className="hidden md:flex items-center gap-2">
          {Object.values(PLATFORMS).map((p) => {
            const acc = accounts.find((a) => a.platform === p.id);
            const isConnected = acc?.status === 'connected';
            return (
              <div
                key={p.id}
                title={`${p.name}: ${isConnected ? `Connected as ${acc.username}` : 'Not connected'}`}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                  isConnected
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-neutral-800 bg-neutral-900/50 text-neutral-500'
                }`}
              >
                {isConnected ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-neutral-500" />
                )}
                <span>{p.name.split(' ')[0]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
}

