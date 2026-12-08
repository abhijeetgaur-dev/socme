'use client';

import React, { useState } from 'react';
import { MediaAttachment, PlatformId, PlatformPublishResult, PLATFORMS } from '@/types';
import {
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  X,
  Share2,
  RefreshCw,
} from 'lucide-react';

interface BroadcastResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  results: PlatformPublishResult[];
  media?: MediaAttachment[];
  onManualOpen?: (platform: PlatformId) => void;
  onRetryPlatform?: (platform: PlatformId) => void;
}

export function BroadcastResultModal({
  isOpen,
  onClose,
  isLoading,
  results,
  media = [],
  onManualOpen,
  onRetryPlatform,
}: BroadcastResultModalProps) {
  if (!isOpen) return null;

  const automatic = results.filter((r) => !r.manualUrl);
  const hasManual = automatic.length < results.length;
  const successCount = automatic.filter((r) => r.success).length;
  const failureCount = automatic.length - successCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div role="dialog" aria-modal="true" aria-label="Posting results" className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-neutral-800 flex items-center justify-center text-white">
              {isLoading ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Share2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                {isLoading ? 'Posting…' : failureCount === 0 ? (hasManual ? 'Finish on X' : 'Posted') : successCount === 0 ? 'Nothing was posted' : 'Partly posted'}
              </h3>
              <p className="text-xs text-neutral-400">
                {isLoading
                  ? 'This usually takes a few seconds'
                  : [automatic.length > 0 && `${successCount} successful · ${failureCount} failed`, hasManual && 'X needs one click from you'].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>

          {!isLoading && (
            <button
              onClick={onClose}
              aria-label="Close"
              className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="p-5 max-h-[60vh] overflow-y-auto space-y-3">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
              <p className="text-sm font-medium text-neutral-300">
                Sending your post
              </p>
              <p className="text-xs text-neutral-500">
                Keep this tab open
              </p>
            </div>
          ) : (
            results.map((res) => {
              if (res.manualUrl) {
                return (
                  <ManualStep key={res.platform} result={res} media={media} onOpen={() => onManualOpen?.(res.platform)} />
                );
              }
              const cfg = PLATFORMS[res.platform];
              return (
                <div
                  key={res.platform}
                  className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                    res.success
                      ? 'bg-emerald-950/20 border-emerald-800/30'
                      : 'bg-rose-950/20 border-rose-800/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {res.success ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-rose-400" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">
                        {cfg?.name || res.platform}
                      </h4>
                      {res.success ? (
                        <p className="text-xs text-emerald-300/80 mt-0.5">
                          Published
                        </p>
                      ) : (
                        <p className="text-xs text-rose-300/90 mt-0.5 break-words max-w-xs">
                          {res.error || 'Failed to publish post'}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {res.success && res.postUrl && (
                      <a
                        href={res.postUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-sky-400 hover:text-sky-300 border border-neutral-700 flex items-center gap-1 transition-colors"
                      >
                        <span>View Post</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {!res.success && onRetryPlatform && (
                      <button
                        onClick={() => onRetryPlatform(res.platform)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-xs font-medium text-rose-300 border border-rose-500/40 flex items-center gap-1 transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {!isLoading && (
          <div className="p-4 border-t border-neutral-800 bg-neutral-950/50 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-sm font-medium text-white transition-colors"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


async function copyImage(dataUrl: string) {
  const toPng = async () => {
    const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
    return new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not convert image'))), 'image/png')
    );
  };
  // Browsers only accept PNG images on the clipboard.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng() })]);
}

function ManualStep({
  result,
  media,
  onOpen,
}: {
  result: PlatformPublishResult;
  media: MediaAttachment[];
  onOpen: () => void;
}) {
  const [copyStatus, setCopyStatus] = useState('');

  return (
    <div className="p-4 rounded-xl border border-sky-800/40 bg-sky-950/20 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-white">{PLATFORMS[result.platform].name}</h4>
          <p className="text-xs text-neutral-300 mt-0.5">
            {result.success ? 'Opened in a new tab. Click Post there to publish.' : 'Not opened yet. Your text will be filled in.'}
          </p>
        </div>
        <a
          href={result.manualUrl}
          target="_blank"
          rel="noreferrer"
          onClick={onOpen}
          className="shrink-0 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-neutral-950 text-xs font-semibold flex items-center gap-1"
        >
          {result.success ? 'Open again' : 'Open X'}
          <ExternalLink className="w-3 h-3" aria-hidden />
        </a>
      </div>
      {media.length > 0 && (
        <div className="text-xs text-neutral-300">
          <p className="mb-2">X can&apos;t receive images this way. Copy each one and paste it into the post.</p>
          <div className="flex flex-wrap items-center gap-2">
            {media.map((m, i) => (
              <button
                key={m.id}
                onClick={async () => {
                  try {
                    await copyImage(m.dataUrl);
                    setCopyStatus(`Image ${i + 1} copied`);
                  } catch {
                    setCopyStatus('Copying is blocked here. Attach the image on X instead.');
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white"
              >
                {media.length === 1 ? 'Copy image' : `Copy image ${i + 1}`}
              </button>
            ))}
            <span role="status">{copyStatus}</span>
          </div>
        </div>
      )}
    </div>
  );
}
