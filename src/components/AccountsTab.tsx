'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, ExternalLink, RefreshCw, Trash2 } from 'lucide-react';
import { PlatformId, PLATFORMS, SocialAccount } from '@/types';
import { PlatformIcon } from './PlatformIcon';

export interface Notice {
  success: boolean;
  message: string;
}

interface Field {
  key: string;
  label: string;
  placeholder?: string;
  secret?: boolean;
}

const FIELDS: Record<PlatformId, Field[]> = {
  linkedin: [
    { key: 'clientId', label: 'Client ID', placeholder: '77…' },
    { key: 'clientSecret', label: 'Client Secret', placeholder: 'WPL_AP1.…', secret: true },
  ],
  twitter: [
    { key: 'apiKey', label: 'API Key (Consumer Key)' },
    { key: 'apiSecret', label: 'API Key Secret (Consumer Secret)', secret: true },
    { key: 'accessToken', label: 'Access Token', placeholder: '1234567890-…' },
    { key: 'accessSecret', label: 'Access Token Secret', secret: true },
  ],
  bluesky: [
    { key: 'identifier', label: 'Handle or email', placeholder: 'you.bsky.social' },
    { key: 'appPassword', label: 'App password', placeholder: 'xxxx-xxxx-xxxx-xxxx', secret: true },
  ],
  mastodon: [
    { key: 'instanceUrl', label: 'Instance URL', placeholder: 'https://mastodon.social' },
    { key: 'accessToken', label: 'Access token', secret: true },
  ],
};

function Link({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline inline-flex items-center gap-1">
      {children}
      <ExternalLink className="w-3 h-3" aria-hidden />
    </a>
  );
}

function CopyBox({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-1.5 flex items-center gap-2 p-2 rounded-lg bg-neutral-950 border border-neutral-800">
      <code className="flex-1 text-xs text-sky-300 break-all select-all">{value}</code>
      <button
        type="button"
        aria-label="Copy"
        onClick={async () => {
          if (!navigator.clipboard) return; // unavailable on plain-http LAN addresses
          await navigator.clipboard.writeText(value);
          setCopied(true);
        }}
        className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800"
      >
        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
      </button>
    </span>
  );
}

function Steps({ platform, origin }: { platform: PlatformId; origin: string }) {
  if (platform === 'linkedin') {
    return (
      <>
        <li>Open your app in the <Link href="https://www.linkedin.com/developers/apps">LinkedIn Developer Portal</Link>.</li>
        <li><b>Products</b> tab: add <b>Share on LinkedIn</b> and <b>Sign In with LinkedIn using OpenID Connect</b>.</li>
        <li><b>Auth</b> tab: add this exact redirect URL. <CopyBox value={`${origin}/api/auth/callback/linkedin`} /></li>
        <li>From the same <b>Auth</b> tab, copy the Client ID and Client Secret into the fields below.</li>
      </>
    );
  }
  if (platform === 'twitter') {
    return (
      <>
        <li><b>Optional.</b> Without keys, SocMe opens X with your post filled in and you click Post, for free. Continue only if you want it fully automatic.</li>
        <li>Open the <Link href="https://console.x.com">X Developer Console</Link>, create an app, and add credits. Posting costs about $0.015, or $0.20 with a link.</li>
        <li>In the app&apos;s <b>User authentication settings</b>, choose <b>Read and write</b>. If it asks for a callback URL, use this one. SocMe never calls it. <CopyBox value="http://localhost:3000" /></li>
        <li><b>After that</b>, generate the API Key and Secret, and the Access Token and Secret. Tokens made before step 3 are read-only and cannot post.</li>
      </>
    );
  }
  if (platform === 'bluesky') {
    return <li>In <Link href="https://bsky.app/settings/app-passwords">Bluesky app passwords</Link>, add one named SocMe and paste it below.</li>;
  }
  return (
    <>
      <li>On your instance, go to <b>Preferences → Development → New application</b>.</li>
      <li>Tick <code>read</code>, <code>write:statuses</code> and <code>write:media</code>, save, and copy the access token.</li>
    </>
  );
}

const noSubscribe = () => () => {};

interface AccountsTabProps {
  accounts: SocialAccount[];
  initialPlatform: PlatformId;
  initialNotice: Notice | null;
  onRefresh: () => Promise<void>;
}

export function AccountsTab({ accounts, initialPlatform, initialNotice, onRefresh }: AccountsTabProps) {
  const [platform, setPlatform] = useState<PlatformId>(initialPlatform);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(initialNotice);
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => 'http://localhost:3000');

  const account = accounts.find((a) => a.platform === platform);
  const name = PLATFORMS[platform].name;
  const isLinkedIn = platform === 'linkedin';
  const hasSavedApp = isLinkedIn && Boolean(account?.credentials.clientId && account.credentials.clientSecret);

  const run = async (action: () => Promise<Notice | null>) => {
    setBusy(true);
    setNotice(null);
    try {
      setNotice(await action());
    } catch (err: unknown) {
      setNotice({ success: false, message: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const send = async (url: string, method: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
  };

  const connect = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      if (isLinkedIn) {
        const data = await send('/api/auth/linkedin/start', 'POST', values);
        if (!data.url) return { success: false, message: data.error || 'Could not start LinkedIn sign-in.' };
        window.location.assign(data.url);
        return null;
      }
      const data = await send('/api/accounts', 'POST', { platform, credentials: values });
      if (!data.success) return { success: false, message: data.error || 'Could not connect.' };
      setValues({});
      await onRefresh();
      return { success: true, message: `Connected as ${data.account.username}.` };
    });
  };

  const test = () =>
    run(async () => {
      const data = await send('/api/accounts/test', 'POST', { platform });
      await onRefresh();
      return data.success
        ? { success: true, message: `Working. Signed in as ${data.account.username}.` }
        : { success: false, message: data.error || 'Connection failed.' };
    });

  const disconnect = () => {
    if (!confirm(`Disconnect ${name}? This deletes its saved keys.`)) return;
    void run(async () => {
      const data = await send(`/api/accounts?platform=${platform}`, 'DELETE');
      if (!data.success) return { success: false, message: data.error || 'Could not disconnect.' };
      await onRefresh();
      return { success: true, message: `${name} disconnected.` };
    });
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Accounts</h1>
      <p className="text-sm text-neutral-400 mt-1 mb-6">Keys are saved in plain text on this computer, in data/store.json.</p>

      <div className="grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] gap-6">
        <div className="grid grid-cols-2 md:grid-cols-1 gap-2 content-start">
          {(Object.keys(PLATFORMS) as PlatformId[]).map((p) => {
            const acc = accounts.find((a) => a.platform === p);
            return (
              <button
                key={p}
                onClick={() => {
                  setPlatform(p);
                  setValues({});
                  setNotice(null);
                }}
                aria-current={platform === p ? 'true' : undefined}
                className={`flex items-center gap-3 p-3 rounded-xl text-left min-w-0 transition-colors ${
                  platform === p ? 'bg-neutral-800' : 'hover:bg-neutral-900'
                }`}
              >
                <PlatformIcon platform={p} className="w-5 h-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{PLATFORMS[p].name}</span>
                  <span
                    className={`block text-xs truncate ${
                      acc?.status === 'connected' ? 'text-emerald-400' : acc ? 'text-rose-400' : 'text-neutral-500'
                    }`}
                  >
                    {acc?.status === 'connected' ? acc.username : acc ? 'Needs attention' : 'Not connected'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <section className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5 sm:p-6 space-y-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{name}</h2>
            {account && (
              <div className="flex gap-2">
                <button onClick={test} disabled={busy} className="px-3 py-1.5 rounded-lg text-sm bg-neutral-800 hover:bg-neutral-700 flex items-center gap-1.5 disabled:opacity-50">
                  <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} aria-hidden /> Test
                </button>
                <button onClick={disconnect} disabled={busy} className="px-3 py-1.5 rounded-lg text-sm text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5 disabled:opacity-50">
                  <Trash2 className="w-3.5 h-3.5" aria-hidden /> Disconnect
                </button>
              </div>
            )}
          </div>

          {(notice || account?.status === 'error') && (
            <div
              role="status"
              className={`p-4 rounded-xl text-sm flex items-start gap-3 ${
                notice?.success ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'
              }`}
            >
              {notice?.success ? <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden /> : <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden />}
              <span className="break-words min-w-0">{notice?.message ??
                (isLinkedIn && !hasSavedApp
                  ? 'The LinkedIn key saved earlier does not work. Follow the steps below to replace it.'
                  : account?.errorMessage)}</span>
            </div>
          )}

          {account?.status === 'connected' && (
            <p className="text-sm text-neutral-300">
              Connected as <b>{account.displayName || account.username}</b>
              {account.expiresAt && `. Reconnect before ${account.expiresAt.slice(0, 10)}`}.
            </p>
          )}

          <ol className="list-decimal pl-5 space-y-3 text-sm text-neutral-300 leading-relaxed">
            <Steps platform={platform} origin={origin} />
          </ol>

          <form onSubmit={connect} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FIELDS[platform].map((f) => (
                <div key={`${platform}-${f.key}`}>
                  <label htmlFor={f.key} className="block text-sm text-neutral-300 mb-1.5">
                    {f.label}
                  </label>
                  <input
                    id={f.key}
                    type={f.secret ? 'password' : 'text'}
                    autoComplete="off"
                    spellCheck={false}
                    required={!hasSavedApp}
                    value={values[f.key] ?? ''}
                    onChange={(e) => {
                      setValues((prev) => ({ ...prev, [f.key]: e.target.value }));
                      setNotice(null);
                    }}
                    placeholder={hasSavedApp ? 'Saved' : f.placeholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-sm font-mono placeholder-neutral-600 outline-none focus:border-sky-500"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-semibold text-sm disabled:opacity-50"
            >
              {busy ? 'Working…' : isLinkedIn ? (account?.status === 'connected' ? 'Reconnect with LinkedIn' : 'Connect with LinkedIn') : 'Save and test'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
