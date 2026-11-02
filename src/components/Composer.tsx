'use client';

import React, { useState } from 'react';
import {
  PLATFORMS,
  PlatformId,
  SocialAccount,
  MediaAttachment,
  PlatformPublishResult,
} from '@/types';
import {
  Send,
  SlidersHorizontal,
  Eye,
  PenTool,
  Check,
  AlertTriangle,
  Sparkles,
  Info,
} from 'lucide-react';
import { MediaDropzone } from './MediaDropzone';
import { PostPreview } from './PostPreview';
import { BroadcastResultModal } from './BroadcastResultModal';

interface ComposerProps {
  accounts: SocialAccount[];
  onNavigateToAccounts: () => void;
}

export function Composer({ accounts, onNavigateToAccounts }: ComposerProps) {
  // Target platforms state: default to all connected platforms
  const connectedPlatformIds = accounts
    .filter((a) => a.status === 'connected')
    .map((a) => a.platform);

  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>(
    connectedPlatformIds.length > 0 ? connectedPlatformIds : ['bluesky', 'twitter']
  );

  const [masterText, setMasterText] = useState('');
  const [media, setMedia] = useState<MediaAttachment[]>([]);
  const [customOverrides, setCustomOverrides] = useState<Partial<Record<PlatformId, string>>>({});
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'editor' | 'preview'>('editor');

  // Broadcast state
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [broadcastResults, setBroadcastResults] = useState<PlatformPublishResult[]>([]);

  // Platform selection toggles
  const togglePlatform = (id: PlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const selectAllConnected = () => {
    setSelectedPlatforms(connectedPlatformIds);
  };

  // Add / Remove media
  const handleAddMedia = (newFiles: MediaAttachment[]) => {
    setMedia((prev) => [...prev, ...newFiles].slice(0, 4));
  };

  const handleRemoveMedia = (id: string) => {
    setMedia((prev) => prev.filter((m) => m.id !== id));
  };

  // Overrides
  const handleOverrideChange = (platform: PlatformId, value: string) => {
    setCustomOverrides((prev) => ({ ...prev, [platform]: value }));
  };

  // Validation checks
  const platformExceeded = selectedPlatforms.find((pid) => {
    const text = (customOverrides[pid] !== undefined && customOverrides[pid] !== '')
      ? customOverrides[pid]!
      : masterText;
    return text.length > PLATFORMS[pid].charLimit;
  });

  const unconnectedSelected = selectedPlatforms.filter((pid) => {
    const acc = accounts.find((a) => a.platform === pid);
    return acc?.status !== 'connected';
  });

  const canPublish =
    selectedPlatforms.length > 0 &&
    (masterText.trim().length > 0 || media.length > 0) &&
    !platformExceeded &&
    !isBroadcasting;

  // Broadcast function
  const handleBroadcast = async () => {
    if (!canPublish) return;

    setIsBroadcasting(true);
    setIsModalOpen(true);
    setBroadcastResults([]);

    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: masterText,
          customOverrides,
          media,
          targetPlatforms: selectedPlatforms,
        }),
      });

      const data = await res.json();
      if (data.results) {
        setBroadcastResults(data.results);
      } else {
        setBroadcastResults(
          selectedPlatforms.map((pid) => ({
            platform: pid,
            success: false,
            error: data.error || 'Broadcast failed',
            timestamp: new Date().toISOString(),
          }))
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBroadcastResults(
        selectedPlatforms.map((pid) => ({
          platform: pid,
          success: false,
          error: msg,
          timestamp: new Date().toISOString(),
        }))
      );
    } finally {
      setIsBroadcasting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Top Header & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-sky-400" />
            Cross-Platform Composer
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Write once, preview, and broadcast everywhere with a single click.
          </p>
        </div>

        {/* Editor vs Preview switch */}
        <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800 self-start sm:self-auto">
          <button
            onClick={() => setViewMode('editor')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'editor'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            Editor
          </button>
          <button
            onClick={() => setViewMode('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'preview'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Live Preview
          </button>
        </div>
      </div>

      {/* Target Platforms Bar */}
      <div className="bg-neutral-900/70 border border-neutral-800 rounded-2xl p-5 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Publish To:
          </span>
          {connectedPlatformIds.length > 0 && (
            <button
              onClick={selectAllConnected}
              className="text-xs text-sky-400 hover:text-sky-300 font-medium transition-colors"
            >
              Select All Connected ({connectedPlatformIds.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(Object.keys(PLATFORMS) as PlatformId[]).map((pid) => {
            const cfg = PLATFORMS[pid];
            const isSelected = selectedPlatforms.includes(pid);
            const account = accounts.find((a) => a.platform === pid);
            const isConnected = account?.status === 'connected';

            return (
              <div
                key={pid}
                onClick={() => togglePlatform(pid)}
                className={`p-3.5 rounded-xl border cursor-pointer select-none transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-neutral-800/90 border-sky-500/70 shadow-md shadow-sky-500/5'
                    : 'bg-neutral-950/60 border-neutral-800/80 hover:bg-neutral-800/30 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-white">{cfg.name}</span>
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                      isSelected
                        ? 'bg-sky-500 border-sky-500 text-white'
                        : 'border-neutral-700 bg-neutral-900'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">Limit: {cfg.charLimit}</span>
                  {isConnected ? (
                    <span className="text-emerald-400 font-medium">Ready</span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateToAccounts();
                      }}
                      className="text-amber-400 hover:underline font-medium"
                    >
                      Setup
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'preview' ? (
        <PostPreview
          selectedPlatforms={selectedPlatforms}
          text={masterText}
          customOverrides={customOverrides}
          media={media}
          accounts={accounts}
        />
      ) : (
        <div className="space-y-6">
          {/* Unconnected platform warnings */}
          {unconnectedSelected.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-800/40 text-xs text-amber-300 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  <strong>{unconnectedSelected.map((p) => PLATFORMS[p].name).join(', ')}</strong> is selected but not configured with API credentials.
                </span>
              </div>
              <button
                onClick={onNavigateToAccounts}
                className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30 font-medium shrink-0"
              >
                Connect Now
              </button>
            </div>
          )}

          {/* Master Post Box */}
          <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Post Content
              </span>
              <button
                onClick={() => setIsCustomizeOpen(!isCustomizeOpen)}
                className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border transition-all ${
                  isCustomizeOpen
                    ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                    : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Customize per platform</span>
              </button>
            </div>

            {/* Textarea */}
            <div className="relative">
              <textarea
                rows={6}
                value={masterText}
                onChange={(e) => setMasterText(e.target.value)}
                placeholder="What's on your mind? Type your post here to broadcast it to all selected platforms..."
                className="w-full p-4 rounded-xl bg-neutral-950 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-sky-500 leading-relaxed resize-y"
              />
            </div>

            {/* Live Character Limit Gauges */}
            {selectedPlatforms.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {selectedPlatforms.map((pid) => {
                  const cfg = PLATFORMS[pid];
                  const currentText =
                    (customOverrides[pid] !== undefined && customOverrides[pid] !== '')
                      ? customOverrides[pid]!
                      : masterText;
                  const count = currentText.length;
                  const limit = cfg.charLimit;
                  const isOver = count > limit;
                  const isClose = count >= limit * 0.9 && !isOver;

                  return (
                    <div
                      key={pid}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium border ${
                        isOver
                          ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                          : isClose
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                      }`}
                    >
                      <span className="font-sans font-normal text-neutral-300">{cfg.name}:</span>
                      <span>
                        {count}/{limit}
                      </span>
                      {isOver && <AlertTriangle className="w-3 h-3 text-rose-400" />}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Media Upload Area */}
            <div className="pt-2 border-t border-neutral-800/80">
              <span className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                Images &amp; Media Attachments
              </span>
              <MediaDropzone
                media={media}
                onAddMedia={handleAddMedia}
                onRemoveMedia={handleRemoveMedia}
                maxFiles={4}
              />
            </div>
          </div>

          {/* Per-Platform Text Overrides Accordion */}
          {isCustomizeOpen && selectedPlatforms.length > 0 && (
            <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-semibold text-white">
                  Platform-Specific Message Overrides
                </h3>
              </div>
              <p className="text-xs text-neutral-400">
                Optional: If you want to customize the wording or hashtags specifically for a network, edit the field below. Leaving a field blank will automatically use your master post text.
              </p>

              <div className="space-y-4 pt-2">
                {selectedPlatforms.map((pid) => {
                  const cfg = PLATFORMS[pid];
                  const currentVal = customOverrides[pid] ?? '';
                  const length = currentVal.length || masterText.length;
                  const isOver = length > cfg.charLimit;

                  return (
                    <div key={pid} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-neutral-300">{cfg.name} Override:</span>
                        <span
                          className={`font-mono ${
                            isOver ? 'text-rose-400 font-bold' : 'text-neutral-400'
                          }`}
                        >
                          {length}/{cfg.charLimit}
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={currentVal}
                        onChange={(e) => handleOverrideChange(pid, e.target.value)}
                        placeholder={`Custom text for ${cfg.name} (optional - defaults to master post)`}
                        className="w-full p-3 rounded-xl bg-neutral-950 border border-neutral-800 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Broadcast Bar */}
          <div className="p-5 rounded-2xl bg-neutral-900/80 border border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <Info className="w-4 h-4 text-sky-400" />
              <span>
                Broadcasting to <strong>{selectedPlatforms.length}</strong> {selectedPlatforms.length === 1 ? 'network' : 'networks'} simultaneously.
              </span>
            </div>

            <button
              onClick={handleBroadcast}
              disabled={!canPublish}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-fuchsia-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold text-sm shadow-xl shadow-sky-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Broadcast Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Broadcast Result & In-Flight Modal */}
      <BroadcastResultModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isLoading={isBroadcasting}
        results={broadcastResults}
      />
    </div>
  );
}

