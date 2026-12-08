'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { MediaAttachment, PlatformId, PLATFORMS, SocialAccount } from '@/types';
import { PlatformIcon } from './PlatformIcon';

interface PostPreviewProps {
  platform: PlatformId;
  text: string;
  media: MediaAttachment[];
  account?: SocialAccount;
}

const LINK_OR_TAG = /(https?:\/\/\S+|[#@][\p{L}\p{N}_]+)/gu;

export function PostPreview({ platform, text, media, account }: PostPreviewProps) {
  const connected = account?.status === 'connected' ? account : undefined;
  const name = connected?.displayName || connected?.username || 'Your name';
  const isLinkedIn = platform === 'linkedin';

  return (
    <article className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4" aria-label={`${PLATFORMS[platform].name} preview`}>
      <header className="flex items-center gap-3 mb-3">
        <div className={`${isLinkedIn ? 'w-11 h-11' : 'w-10 h-10'} rounded-full bg-neutral-800 overflow-hidden shrink-0 grid place-items-center text-sm font-semibold text-neutral-400`}>
          {connected?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={connected.avatarUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            name[0].toUpperCase()
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{name}</p>
          <p className="text-xs text-neutral-500 truncate flex items-center gap-1">
            {isLinkedIn ? (
              <>
                Now · <Globe className="w-3 h-3" aria-hidden />
              </>
            ) : (
              `${connected?.username ?? '@username'} · now`
            )}
          </p>
        </div>
        <PlatformIcon platform={platform} className={`w-5 h-5 ${isLinkedIn ? 'text-[#4b9bea]' : 'text-neutral-400'}`} />
      </header>

      <p className="text-[15px] text-neutral-200 whitespace-pre-wrap break-words leading-relaxed">
        {text ? (
          text.split(LINK_OR_TAG).map((part, i) =>
            i % 2 === 1 ? (
              <span key={i} className="text-sky-400">
                {part}
              </span>
            ) : (
              part
            )
          )
        ) : (
          <span className="text-neutral-600">Your post will appear here.</span>
        )}
      </p>

      {media.length > 0 && (
        <div className={`mt-3 grid gap-0.5 rounded-xl overflow-hidden ${media.length > 1 ? 'grid-cols-2' : ''}`}>
          {media.map((m) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={m.id} src={m.dataUrl} alt="" className={`w-full object-cover ${media.length > 1 ? 'h-36' : 'max-h-72'}`} />
          ))}
        </div>
      )}
    </article>
  );
}
