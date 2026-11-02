'use client';

import React, { useState } from 'react';
import {
  PLATFORMS,
  PlatformId,
  SocialAccount,
} from '@/types';
import {
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Trash2,
  KeyRound,
  ShieldCheck,
  Info,
} from 'lucide-react';

interface AccountsTabProps {
  accounts: SocialAccount[];
  onRefresh: () => void;
}

export function AccountsTab({ accounts, onRefresh }: AccountsTabProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>('bluesky');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const currentAccount = accounts.find((a) => a.platform === selectedPlatform);

  const handleFieldChange = (key: string, val: string) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
    setTestResult(null);
  };

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: selectedPlatform,
          credentials: formValues,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setTestResult({
          success: false,
          message: data.error || 'Failed to verify account credentials.',
        });
      } else {
        setTestResult({
          success: true,
          message: `Successfully connected as ${data.account.username || 'user'}!`,
        });
        setFormValues({});
        onRefresh();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setTestResult({ success: false, message: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTestExisting = async () => {
    setIsSubmitting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/accounts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform: selectedPlatform }),
      });
      const data = await res.json();
      if (data.success) {
        setTestResult({
          success: true,
          message: `Connection healthy! Verified as ${data.account.username}`,
        });
        onRefresh();
      } else {
        setTestResult({
          success: false,
          message: data.error || 'Connection failed.',
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setTestResult({ success: false, message: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm(`Are you sure you want to disconnect ${PLATFORMS[selectedPlatform].name}?`)) {
      return;
    }
    setIsSubmitting(true);
    try {
      await fetch(`/api/accounts?platform=${selectedPlatform}`, {
        method: 'DELETE',
      });
      setFormValues({});
      setTestResult({ success: true, message: 'Account disconnected.' });
      onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6">
      {/* Intro Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <KeyRound className="w-6 h-6 text-sky-400" />
          Social Account Connections
        </h1>
        <p className="text-sm text-neutral-400 mt-1">
          Connect your social platform credentials. These are stored locally and used only when you broadcast.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left column: Platform Selection Cards */}
        <div className="md:col-span-4 space-y-3">
          {(Object.keys(PLATFORMS) as PlatformId[]).map((pid) => {
            const config = PLATFORMS[pid];
            const acc = accounts.find((a) => a.platform === pid);
            const isConnected = acc?.status === 'connected';
            const isSelected = selectedPlatform === pid;

            return (
              <button
                key={pid}
                onClick={() => {
                  setSelectedPlatform(pid);
                  setFormValues({});
                  setTestResult(null);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-neutral-800/90 border-sky-500/60 shadow-lg shadow-sky-500/5'
                    : 'bg-neutral-900/60 border-neutral-800/80 hover:bg-neutral-800/40 hover:border-neutral-700'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 font-medium text-white">
                    <span>{config.name}</span>
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">
                    {isConnected ? acc?.username : 'Not configured'}
                  </div>
                </div>

                <div>
                  {isConnected ? (
                    <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      <CheckCircle2 className="w-3 h-3" />
                      Active
                    </span>
                  ) : acc?.status === 'error' ? (
                    <span className="flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                      <AlertTriangle className="w-3 h-3" />
                      Error
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-neutral-500 bg-neutral-800 px-2 py-0.5 rounded-full">
                      Offline
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right column: Platform Setup Form & Guide */}
        <div className="md:col-span-8 bg-neutral-900/80 border border-neutral-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-800 mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <span>Configure {PLATFORMS[selectedPlatform].name}</span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                {PLATFORMS[selectedPlatform].description}
              </p>
            </div>

            {currentAccount && currentAccount.status === 'connected' && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleTestExisting}
                  disabled={isSubmitting}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title="Verify existing connection"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                  Test Health
                </button>
                <button
                  onClick={handleDisconnect}
                  disabled={isSubmitting}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title="Disconnect account"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Disconnect
                </button>
              </div>
            )}
          </div>

          {/* Test Status Banner */}
          {testResult && (
            <div
              className={`mb-6 p-4 rounded-xl border text-sm flex items-start gap-3 ${
                testResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {testResult.success ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 break-words">
                <p className="font-medium">
                  {testResult.success ? 'Success' : 'Connection Error'}
                </p>
                <p className="text-xs mt-0.5 opacity-90">{testResult.message}</p>
              </div>
            </div>
          )}

          {/* Connected Profile Card if Active */}
          {currentAccount?.status === 'connected' && (
            <div className="mb-6 p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white font-bold text-base overflow-hidden border border-neutral-700">
                {currentAccount.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentAccount.avatarUrl}
                    alt={currentAccount.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  currentAccount.username.slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {currentAccount.displayName || currentAccount.username}
                </p>
                <p className="text-xs text-neutral-400">{currentAccount.username}</p>
                <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Credentials verified & ready to broadcast
                </p>
              </div>
            </div>
          )}

          {/* Platform-Specific Configuration Forms */}
          <form onSubmit={handleSaveAndTest} className="space-y-4">
            {selectedPlatform === 'bluesky' && (
              <>
                <div className="p-3.5 rounded-xl bg-sky-950/20 border border-sky-800/30 text-xs text-sky-300 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Info className="w-4 h-4 text-sky-400" />
                    How to get your Bluesky App Password:
                  </div>
                  <ol className="list-decimal list-inside space-y-0.5 text-sky-200/80 pl-1">
                    <li>Log in to <a href="https://bsky.app" target="_blank" rel="noreferrer" className="underline hover:text-white">bsky.app</a></li>
                    <li>Go to <strong>Settings</strong> &gt; <strong>App Passwords</strong></li>
                    <li>Click <strong>Add App Password</strong>, name it &quot;SocMe&quot;, and copy the generated key.</li>
                  </ol>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Bluesky Handle or Email
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. handle.bsky.social"
                    value={formValues.identifier || ''}
                    onChange={(e) => handleFieldChange('identifier', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    App Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="xxxx-xxxx-xxxx-xxxx"
                    value={formValues.appPassword || ''}
                    onChange={(e) => handleFieldChange('appPassword', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </>
            )}

            {selectedPlatform === 'twitter' && (
              <>
                <div className="p-3.5 rounded-xl bg-neutral-800/50 border border-neutral-700/50 text-xs text-neutral-300 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-medium text-white">
                    <Info className="w-4 h-4 text-sky-400" />
                    How to configure X (Twitter) API Keys:
                  </div>
                  <ol className="list-decimal list-inside space-y-0.5 text-neutral-300 pl-1">
                    <li>Go to <a href="https://developer.x.com/portal/dashboard" target="_blank" rel="noreferrer" className="underline hover:text-white inline-flex items-center gap-0.5">X Developer Portal <ExternalLink className="w-3 h-3" /></a></li>
                    <li>Ensure User Authentication Settings are set to <strong>Read and Write</strong></li>
                    <li>Generate your <strong>API Key &amp; Secret</strong> and <strong>Access Token &amp; Secret</strong></li>
                  </ol>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                      API Key (Consumer Key)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. abcd1234efgh..."
                      value={formValues.apiKey || ''}
                      onChange={(e) => handleFieldChange('apiKey', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                      API Secret
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="e.g. secret..."
                      value={formValues.apiSecret || ''}
                      onChange={(e) => handleFieldChange('apiSecret', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                      Access Token
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 12345-abcd..."
                      value={formValues.accessToken || ''}
                      onChange={(e) => handleFieldChange('accessToken', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                      Access Token Secret
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="e.g. access secret..."
                      value={formValues.accessSecret || ''}
                      onChange={(e) => handleFieldChange('accessSecret', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                </div>
              </>
            )}

            {selectedPlatform === 'linkedin' && (
              <>
                <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-800/30 text-xs text-blue-300 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-medium text-white">
                    <Info className="w-4 h-4 text-blue-400" />
                    LinkedIn Developer App Setup:
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-blue-200/90 pl-1">
                    <li>Go to your app in the <a href="https://www.linkedin.com/developers/apps" target="_blank" rel="noreferrer" className="underline hover:text-white inline-flex items-center gap-0.5">LinkedIn Developer Portal <ExternalLink className="w-3 h-3" /></a></li>
                    <li>Under the <strong>Auth</strong> tab, add this Authorized redirect URL:</li>
                  </ol>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-neutral-950 border border-blue-800/50">
                    <code className="text-[11px] text-sky-300 font-mono flex-1 select-all break-all">
                      http://localhost:3000/api/auth/callback/linkedin
                    </code>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText('http://localhost:3000/api/auth/callback/linkedin')}
                      className="px-2 py-1 rounded bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-[10px] font-medium border border-blue-500/30 shrink-0"
                    >
                      Copy URI
                    </button>
                  </div>
                  <p className="text-[11px] text-blue-300/80">
                    Under the <strong>Products</strong> tab, enable <em>Share on LinkedIn</em> and <em>Sign In with LinkedIn using OpenID Connect</em>.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                    Option A: 1-Click Connect (Recommended)
                  </h4>
                  <p className="text-xs text-neutral-400">
                    Found under the <strong>Auth</strong> tab of your LinkedIn Developer App:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1">
                        Client ID
                      </label>
                      <input
                        type="text"
                        placeholder="77..."
                        value={formValues.clientId || ''}
                        onChange={(e) => handleFieldChange('clientId', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-300 mb-1">
                        Client Secret
                      </label>
                      <input
                        type="password"
                        placeholder="Secret..."
                        value={formValues.clientSecret || ''}
                        onChange={(e) => handleFieldChange('clientSecret', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!formValues.clientId || !formValues.clientSecret}
                    onClick={() => {
                      const state = btoa(JSON.stringify({ clientId: formValues.clientId, clientSecret: formValues.clientSecret }));
                      const redirect = encodeURIComponent(`${window.location.origin}/api/auth/callback/linkedin`);
                      const scope = encodeURIComponent('openid profile email w_member_social');
                      window.location.href = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${formValues.clientId}&redirect_uri=${redirect}&scope=${scope}&state=${state}`;
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Authorize with LinkedIn (1-Click)</span>
                  </button>
                </div>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-neutral-800"></div>
                  <span className="flex-shrink mx-3 text-xs text-neutral-500 font-medium">OR</span>
                  <div className="flex-grow border-t border-neutral-800"></div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Option B: Paste OAuth Access Token Directly
                  </label>
                  <textarea
                    rows={2}
                    placeholder="AQV... (Generated from Developer Portal Tools > OAuth 2.0 Tools)"
                    value={formValues.accessToken || ''}
                    onChange={(e) => handleFieldChange('accessToken', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </>
            )}

            {selectedPlatform === 'mastodon' && (
              <>
                <div className="p-3.5 rounded-xl bg-indigo-950/20 border border-indigo-800/30 text-xs text-indigo-300 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Info className="w-4 h-4 text-indigo-400" />
                    How to get your Mastodon Token:
                  </div>
                  <ol className="list-decimal list-inside space-y-0.5 text-indigo-200/80 pl-1">
                    <li>Open your Mastodon instance (e.g. <code>mastodon.social</code>)</li>
                    <li>Go to <strong>Preferences</strong> &gt; <strong>Development</strong> &gt; <strong>New application</strong></li>
                    <li>Grant <code>read</code> and <code>write:statuses</code> scopes, submit, and copy your Access Token.</li>
                  </ol>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Mastodon Instance URL
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://mastodon.social"
                    value={formValues.instanceUrl || ''}
                    onChange={(e) => handleFieldChange('instanceUrl', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    User Access Token
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Your personal access token..."
                    value={formValues.accessToken || ''}
                    onChange={(e) => handleFieldChange('accessToken', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-medium text-sm shadow-lg shadow-sky-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Save &amp; Test Connection</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

