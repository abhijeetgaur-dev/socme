import React from 'react';
import { AtSign, Cloud } from 'lucide-react';
import { PlatformId } from '@/types';

const X_PATH =
  'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z';
const LINKEDIN_PATH =
  'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.128 2.062 2.062 0 0 1 0 4.128zm1.782 13.019H3.555V9h3.564v11.452z';

export function PlatformIcon({ platform, className = 'w-4 h-4' }: { platform: PlatformId; className?: string }) {
  if (platform === 'bluesky') return <Cloud className={className} aria-hidden />;
  if (platform === 'mastodon') return <AtSign className={className} aria-hidden />;
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d={platform === 'twitter' ? X_PATH : LINKEDIN_PATH} />
    </svg>
  );
}
