'use client';

import React, { useState } from 'react';
import { AlertTriangle, Check, Send } from 'lucide-react';
import { MediaAttachment, PlatformId, PlatformPublishResult, PLATFORMS, SocialAccount } from '@/types';
import { containsUrl, countChars, textFor } from '@/lib/textLength';
import { prepareImage } from '@/lib/prepareImage';
import { BroadcastResultModal } from './BroadcastResultModal';
import { MediaDropzone } from './MediaDropzone';
import { PlatformIcon } from './PlatformIcon';
import { PostPreview } from './PostPreview';

const MAX_IMAGES = 4;
const PRIMARY: PlatformId[] = ['linkedin', 'twitter'];

interface ComposerProps {
  accounts: SocialAccount[];
  onSetup: (platform: PlatformId) => void;
}

export function Composer({ accounts, onSetup }: ComposerProps) {
  const connected = accounts.filter((a) => a.status === 'connected').map((a) => a.platform);
  // Without API keys (which cost money) X still works: we open it with the post
  // filled in and the user clicks Post.
  const manualX = !connected.includes('twitter');
  const available: PlatformId[] = manualX ? [...connected, 'twitter'] : connected;
  const visible = (Object.keys(PLATFORMS) as PlatformId[]).filter(
    (p) => PRIMARY.includes(p) || connected.includes(p)
  );

  // Every connected network is on unless switched off, so connecting one
  // selects it without any extra step.
  const [switchedOff, setSwitchedOff] = useState<PlatformId[]>([]);
  const selected = available.filter((p) => !switchedOff.includes(p));

  const [text, setText] = useState('');
  const [overrides, setOverrides] = useState<Partial<Record<PlatformId, string>>>({});
  const [media, setMedia] = useState<MediaAttachment[]>([]);
  const [mediaError, setMediaError] = useState('');
  const [customizing, setCustomizing] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [results, setResults] = useState<PlatformPublishResult[]>([]);

  const activeOverrides = customizing ? overrides : {};
  const textOf = (p: PlatformId) => textFor(p, text, activeOverrides);
  const isOver = (p: PlatformId) => countChars(p, textOf(p)) > PLATFORMS[p].charLimit;

  const blocker =
    selected.length === 0
      ? 'Choose at least one network.'
      : selected.some((p) => !textOf(p).trim()) && media.length === 0
      ? 'Write something to post.'
      : selected.some(isOver)
      ? `Too long for ${selected.filter(isOver).map((p) => PLATFORMS[p].name).join(' and ')}.`
      : '';

  const toggle = (p: PlatformId) =>
    setSwitchedOff((off) => (off.includes(p) ? off.filter((x) => x !== p) : [...off, p]));

  const addFiles = async (files: File[]) => {
    setMediaError('');
    for (const file of files) {
      try {
        const item = await prepareImage(file);
        setMedia((prev) => (prev.length < MAX_IMAGES ? [...prev, item] : prev));
      } catch (err) {
        setMediaError(err instanceof Error ? err.message : String(err));
      }
    }
  };

  const publish = async (targets: PlatformId[]) => {
    if (publishing) return;
    const kept = modalOpen ? results.filter((r) => !targets.includes(r.platform)) : [];
    setPublishing(true);
    setModalOpen(true);

    const failAll = (error: string): PlatformPublishResult[] =>
      apiTargets.map((platform) => ({ platform, success: false, error, timestamp: new Date().toISOString() }));

    const apiTargets = targets.filter((p) => connected.includes(p));
    let outcome: PlatformPublishResult[] = [];
    if (apiTargets.length > 0) try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, customOverrides: activeOverrides, media, targetPlatforms: apiTargets }),
      });
      const data = await res.json();
      outcome = data.results ?? failAll(data.error || 'Posting failed.');
    } catch {
      // The request may have reached the server, so don't claim it wasn't posted.
      outcome = failAll('Lost connection to SocMe. It may have posted, so check before retrying.');
    }
    if (manualX && targets.includes('twitter')) {
      const manualUrl = `https://x.com/intent/post?${new URLSearchParams({ text: textOf('twitter') })}`;
      // Stay here if something failed, so the error is seen first. The browser may
      // also block the new tab; either way the results window has a button for it.
      let opened: Window | null = null;
      if (outcome.every((r) => r.success)) {
        opened = window.open(manualUrl, '_blank');
        if (opened) opened.opener = null;
      }
      outcome.push({ platform: 'twitter', success: opened !== null, manualUrl, timestamp: new Date().toISOString() });
    }
    setResults([...kept, ...outcome]);
    setPublishing(false);
  };

  const closeModal = () => {
    setModalOpen(false);
    const posted = results.filter((r) => r.success).map((r) => r.platform);
    if (results.every((r) => r.success)) {
      setText('');
      setOverrides({});
      setMedia([]);
      setSwitchedOff([]);
    } else {
      // Keep the draft for the networks that failed, without reposting to the rest.
      setSwitchedOff((off) => [...new Set([...off, ...posted])]);
    }
    setResults([]);
  };

  return (
    <div
      className="max-w-6xl mx-auto py-8 px-4 sm:px-6"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        const files = Array.from(e.dataTransfer.files);
        if (files.length === 0) return;
        e.preventDefault();
        void addFiles(files);
      }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-8">
        <section className="space-y-4 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">New post</h1>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Post to">
            {visible.map((p) => {
              const ready = available.includes(p);
              const on = selected.includes(p);
              return (
                <button
                  key={p}
                  onClick={() => (ready ? toggle(p) : onSetup(p))}
                  aria-pressed={ready ? on : undefined}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-sm font-medium transition-colors ${
                    on
                      ? 'border-sky-500 bg-sky-500/10 text-white'
                      : ready
                      ? 'border-neutral-700 text-neutral-400 hover:text-white'
                      : 'border-dashed border-amber-500/50 text-amber-300 hover:bg-amber-500/10'
                  }`}
                >
                  <PlatformIcon platform={p} />
                  {ready ? PLATFORMS[p].name : `Connect ${PLATFORMS[p].name}`}
                  {p === 'twitter' && manualX && <span className="text-xs text-neutral-400">you click Post</span>}
                  {on && <Check className="w-4 h-4 text-sky-400" aria-hidden />}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 focus-within:border-neutral-600 transition-colors">
            <textarea
              rows={9}
              value={text}
              aria-label="Post text"
              onChange={(e) => setText(e.target.value)}
              onPaste={(e) => {
                const files = Array.from(e.clipboardData.files);
                if (files.length > 0) {
                  e.preventDefault();
                  void addFiles(files);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !blocker && !modalOpen) void publish(selected);
              }}
              placeholder="What do you want to share?"
              className="w-full p-5 bg-transparent text-base leading-relaxed placeholder-neutral-500 outline-none resize-y"
            />
            <div className="px-3 py-2 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-2">
              <MediaDropzone
                media={media}
                maxFiles={MAX_IMAGES}
                onFiles={addFiles}
                onRemove={(id) => setMedia((prev) => prev.filter((m) => m.id !== id))}
              />
              <div className="flex flex-wrap gap-4 px-2 text-xs font-mono">
                {selected.map((p) => {
                  const count = countChars(p, textOf(p));
                  const limit = PLATFORMS[p].charLimit;
                  return (
                    <span
                      key={p}
                      title={PLATFORMS[p].name}
                      className={`flex items-center gap-1.5 ${
                        count > limit ? 'text-rose-400' : count >= limit * 0.9 ? 'text-amber-400' : 'text-neutral-400'
                      }`}
                    >
                      <PlatformIcon platform={p} className="w-3 h-3" />
                      {count}/{limit}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {mediaError && (
            <p role="alert" className="text-sm text-rose-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden />
              {mediaError}
            </p>
          )}

          {selected.length > 0 && (
            <label className="flex items-center gap-2.5 text-sm text-neutral-300 w-fit cursor-pointer">
              <input
                type="checkbox"
                checked={customizing}
                onChange={(e) => setCustomizing(e.target.checked)}
                className="w-4 h-4 accent-sky-500"
              />
              Use different wording per network
            </label>
          )}

          {customizing &&
            selected.map((p) => (
              <div key={p}>
                <label htmlFor={`override-${p}`} className="flex items-center gap-2 text-sm text-neutral-300 mb-1.5">
                  <PlatformIcon platform={p} /> {PLATFORMS[p].name} version
                </label>
                <textarea
                  id={`override-${p}`}
                  rows={4}
                  value={overrides[p] ?? ''}
                  onChange={(e) => setOverrides((prev) => ({ ...prev, [p]: e.target.value }))}
                  placeholder="Leave blank to use the text above"
                  className="w-full p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 text-sm placeholder-neutral-500 outline-none focus:border-neutral-600"
                />
              </div>
            ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-sm text-neutral-400">
              {blocker ||
                (connected.includes('twitter') && selected.includes('twitter') && containsUrl(textOf('twitter'))
                  ? 'X charges about $0.20 for posts with a link, $0.015 without.'
                  : 'Ctrl + Enter to post')}
            </p>
            <button
              onClick={() => publish(selected)}
              disabled={Boolean(blocker) || publishing}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:bg-neutral-800 disabled:text-neutral-500 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" aria-hidden />
              {manualX && selected.length === 1 && selected[0] === 'twitter'
                ? 'Open in X'
                : selected.length > 0 ? `Post to ${selected.map((p) => PLATFORMS[p].name).join(' + ')}` : 'Post'}
            </button>
          </div>
        </section>

        <aside className="space-y-4 min-w-0 lg:pt-12" aria-label="Preview">
          {(selected.length > 0 ? selected : PRIMARY).map((p) => (
            <PostPreview
              key={p}
              platform={p}
              text={textOf(p)}
              media={media}
              account={accounts.find((a) => a.platform === p)}
            />
          ))}
        </aside>
      </div>

      <BroadcastResultModal
        isOpen={modalOpen}
        onClose={closeModal}
        isLoading={publishing}
        results={results}
        media={media}
        onManualOpen={(p) =>
          setResults((prev) => prev.map((r) => (r.platform === p ? { ...r, success: true } : r)))
        }
        onRetryPlatform={(p) => publish([p])}
      />
    </div>
  );
}
