'use client';

import React, { useState } from 'react';
import { PlatformId, MediaAttachment, SocialAccount, PLATFORMS } from '@/types';
import { MessageSquare, Heart, Repeat, Share, MoreHorizontal, Globe, ThumbsUp } from 'lucide-react';

interface PostPreviewProps {
  selectedPlatforms: PlatformId[];
  text: string;
  customOverrides?: Partial<Record<PlatformId, string>>;
  media: MediaAttachment[];
  accounts: SocialAccount[];
}

export function PostPreview({
  selectedPlatforms,
  text,
  customOverrides = {},
  media,
  accounts,
}: PostPreviewProps) {
  const [activePreviewPlatform, setActivePreviewPlatform] = useState<PlatformId>(
    selectedPlatforms[0] || 'bluesky'
  );

  const currentPlatform = selectedPlatforms.includes(activePreviewPlatform)
    ? activePreviewPlatform
    : selectedPlatforms[0] || 'bluesky';

  const account = accounts.find((a) => a.platform === currentPlatform);
  const displayText =
    (customOverrides[currentPlatform] !== undefined && customOverrides[currentPlatform] !== '')
      ? customOverrides[currentPlatform]!
      : text;

  if (selectedPlatforms.length === 0) {
    return (
      <div className="h-64 rounded-2xl border border-dashed border-neutral-800 flex items-center justify-center text-xs text-neutral-500">
        Select at least one platform to view live post preview.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Platform Switcher Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-neutral-900/60 rounded-xl border border-neutral-800 w-fit">
        {selectedPlatforms.map((pid) => {
          const cfg = PLATFORMS[pid];
          const isSelected = currentPlatform === pid;
          return (
            <button
              key={pid}
              onClick={() => setActivePreviewPlatform(pid)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {cfg.name}
            </button>
          );
        })}
      </div>

      {/* Simulated Card Container */}
      <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5 shadow-xl transition-all">
        {/* ================= BLUESKY PREVIEW ================= */}
        {currentPlatform === 'bluesky' && (
          <div className="space-y-3 font-sans">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-sky-500 flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                {account?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={account.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  (account?.displayName || 'BS').slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 leading-tight">
                  <span className="font-bold text-sm text-neutral-100 truncate">
                    {account?.displayName || 'Bluesky User'}
                  </span>
                  <span className="text-xs text-neutral-400 truncate">
                    {account?.username ? `@${account.username.replace('@', '')}` : '@handle.bsky.social'}
                  </span>
                  <span className="text-xs text-neutral-500">· now</span>
                </div>
              </div>
            </div>

            <div className="text-sm text-neutral-200 whitespace-pre-wrap break-words leading-relaxed pl-13">
              {displayText || <span className="text-neutral-600 italic">No text provided...</span>}
            </div>

            {media.length > 0 && (
              <div className="pl-13">
                <div
                  className={`grid gap-2 rounded-xl overflow-hidden border border-neutral-800 ${
                    media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                  }`}
                >
                  {media.slice(0, 4).map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={m.id}
                      src={m.dataUrl}
                      alt="attachment"
                      className="w-full h-48 object-cover bg-neutral-900"
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-neutral-400 text-xs pt-2 pl-13">
              <div className="flex items-center gap-1 hover:text-sky-400 cursor-pointer">
                <MessageSquare className="w-4 h-4" /> 0
              </div>
              <div className="flex items-center gap-1 hover:text-emerald-400 cursor-pointer">
                <Repeat className="w-4 h-4" /> 0
              </div>
              <div className="flex items-center gap-1 hover:text-rose-400 cursor-pointer">
                <Heart className="w-4 h-4" /> 0
              </div>
              <div className="flex items-center gap-1 hover:text-neutral-200 cursor-pointer">
                <Share className="w-4 h-4" />
              </div>
            </div>
          </div>
        )}

        {/* ================= TWITTER / X PREVIEW ================= */}
        {currentPlatform === 'twitter' && (
          <div className="space-y-3 font-sans">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-neutral-800 flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                {account?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={account.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  (account?.displayName || 'X').slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 leading-tight">
                    <span className="font-bold text-sm text-white truncate">
                      {account?.displayName || 'X User'}
                    </span>
                    <span className="text-xs text-neutral-500 truncate">
                      {account?.username || '@username'}
                    </span>
                    <span className="text-xs text-neutral-500">· now</span>
                  </div>
                  <MoreHorizontal className="w-4 h-4 text-neutral-500" />
                </div>

                <div className="text-sm text-neutral-200 whitespace-pre-wrap break-words leading-relaxed mt-2">
                  {displayText || <span className="text-neutral-600 italic">No text provided...</span>}
                </div>

                {media.length > 0 && (
                  <div
                    className={`grid gap-2 rounded-2xl overflow-hidden border border-neutral-800 mt-3 ${
                      media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                    }`}
                  >
                    {media.slice(0, 4).map((m) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={m.id}
                        src={m.dataUrl}
                        alt="attachment"
                        className="w-full h-48 object-cover bg-neutral-900"
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-neutral-500 text-xs pt-3 mt-1 border-t border-neutral-900">
                  <div className="flex items-center gap-1.5 hover:text-sky-400 cursor-pointer">
                    <MessageSquare className="w-4 h-4" /> 0
                  </div>
                  <div className="flex items-center gap-1.5 hover:text-emerald-400 cursor-pointer">
                    <Repeat className="w-4 h-4" /> 0
                  </div>
                  <div className="flex items-center gap-1.5 hover:text-rose-400 cursor-pointer">
                    <Heart className="w-4 h-4" /> 0
                  </div>
                  <div className="flex items-center gap-1.5 hover:text-sky-400 cursor-pointer">
                    <Share className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= LINKEDIN PREVIEW ================= */}
        {currentPlatform === 'linkedin' && (
          <div className="space-y-3 font-sans">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-base shrink-0 overflow-hidden">
                {account?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={account.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  (account?.displayName || 'LI').slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-sm text-white">
                      {account?.displayName || 'LinkedIn Professional'}
                    </h4>
                    <p className="text-xs text-neutral-400 leading-tight">
                      Software Developer &amp; Creator
                    </p>
                    <div className="flex items-center gap-1 text-[11px] text-neutral-500 mt-0.5">
                      <span>Just now</span>
                      <span>•</span>
                      <Globe className="w-3 h-3 text-neutral-400" />
                    </div>
                  </div>
                  <MoreHorizontal className="w-4 h-4 text-neutral-500" />
                </div>
              </div>
            </div>

            <div className="text-sm text-neutral-200 whitespace-pre-wrap break-words leading-relaxed pt-1">
              {displayText || <span className="text-neutral-600 italic">No text provided...</span>}
            </div>

            {media.length > 0 && (
              <div className="rounded-xl overflow-hidden border border-neutral-800 mt-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={media[0].dataUrl}
                  alt="attachment"
                  className="w-full max-h-72 object-cover bg-neutral-900"
                />
              </div>
            )}

            <div className="flex items-center justify-around text-neutral-400 text-xs pt-3 border-t border-neutral-900">
              <div className="flex items-center gap-1.5 hover:text-blue-400 cursor-pointer py-1">
                <ThumbsUp className="w-4 h-4" /> Like
              </div>
              <div className="flex items-center gap-1.5 hover:text-blue-400 cursor-pointer py-1">
                <MessageSquare className="w-4 h-4" /> Comment
              </div>
              <div className="flex items-center gap-1.5 hover:text-blue-400 cursor-pointer py-1">
                <Repeat className="w-4 h-4" /> Repost
              </div>
              <div className="flex items-center gap-1.5 hover:text-blue-400 cursor-pointer py-1">
                <Share className="w-4 h-4" /> Send
              </div>
            </div>
          </div>
        )}

        {/* ================= MASTODON PREVIEW ================= */}
        {currentPlatform === 'mastodon' && (
          <div className="space-y-3 font-sans">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                {account?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={account.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  (account?.displayName || 'MD').slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 leading-tight">
                  <span className="font-bold text-sm text-neutral-100 truncate">
                    {account?.displayName || 'Mastodon User'}
                  </span>
                  <span className="text-xs text-neutral-400 truncate">
                    {account?.username || '@user@mastodon.social'}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-sm text-neutral-200 whitespace-pre-wrap break-words leading-relaxed">
              {displayText || <span className="text-neutral-600 italic">No text provided...</span>}
            </div>

            {media.length > 0 && (
              <div
                className={`grid gap-2 rounded-xl overflow-hidden border border-neutral-800 ${
                  media.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                {media.slice(0, 4).map((m) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={m.id}
                    src={m.dataUrl}
                    alt="attachment"
                    className="w-full h-48 object-cover bg-neutral-900"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

