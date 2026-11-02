'use client';

import React from 'react';
import { PlatformPublishResult, PLATFORMS } from '@/types';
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
  onRetryPlatform?: (platform: string) => void;
}

export function BroadcastResultModal({
  isOpen,
  onClose,
  isLoading,
  results,
  onRetryPlatform,
}: BroadcastResultModalProps) {
  if (!isOpen) return null;

  const successCount = results.filter((r) => r.success).length;
  const failureCount = results.filter((r) => !r.success).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white">
              {isLoading ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Share2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                {isLoading ? 'Broadcasting Post...' : 'Broadcast Summary'}
              </h3>
              <p className="text-xs text-neutral-400">
                {isLoading
                  ? 'Connecting to social networks and publishing your content'
                  : `${successCount} successful · ${failureCount} failed`}
              </p>
            </div>
          </div>

          {!isLoading && (
            <button
              onClick={onClose}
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
                Dispatching to selected platforms concurrently...
              </p>
              <p className="text-xs text-neutral-500">
                Uploading media and verifying platform responses
              </p>
            </div>
          ) : (
            results.map((res) => {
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
                          Post published successfully!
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

