import { PlatformId } from '@/types';
import { PlatformAdapter } from './types';
import { blueskyAdapter } from './bluesky';
import { twitterAdapter } from './twitter';
import { linkedinAdapter } from './linkedin';
import { mastodonAdapter } from './mastodon';

const adapters: Record<PlatformId, PlatformAdapter> = {
  bluesky: blueskyAdapter,
  twitter: twitterAdapter,
  linkedin: linkedinAdapter,
  mastodon: mastodonAdapter,
};

export function getAdapter(platform: PlatformId): PlatformAdapter | null {
  return adapters[platform] || null;
}

export * from './types';

