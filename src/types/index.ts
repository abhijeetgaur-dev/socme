export type PlatformId = 'bluesky' | 'twitter' | 'linkedin' | 'mastodon';

export interface PlatformConfig {
  id: PlatformId;
  name: string;
  charLimit: number;
  maxMedia: number;
  supportedMediaTypes: string[];
  color: string;
  badgeBg: string;
  description: string;
}

export const PLATFORMS: Record<PlatformId, PlatformConfig> = {
  linkedin: {
    id: 'linkedin',
    name: 'LinkedIn',
    charLimit: 3000,
    maxMedia: 9,
    supportedMediaTypes: ['image/jpeg', 'image/png', 'image/gif'],
    color: '#0a66c2',
    badgeBg: 'bg-blue-600/10 text-blue-400 border-blue-500/20',
    description: 'Professional networking platform. Uses your LinkedIn Developer App OAuth token.',
  },
  twitter: {
    id: 'twitter',
    name: 'X',
    charLimit: 280,
    maxMedia: 4,
    supportedMediaTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    color: '#ffffff',
    badgeBg: 'bg-neutral-800 text-neutral-200 border-neutral-700',
    description: 'Post to X using your Developer Portal API Key & Access Tokens (v2 write access).',
  },
  bluesky: {
    id: 'bluesky',
    name: 'Bluesky',
    charLimit: 300,
    maxMedia: 4,
    supportedMediaTypes: ['image/jpeg', 'image/png', 'image/webp'],
    color: '#0085ff',
    badgeBg: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    description: 'Decentralized social app powered by AT Protocol. Uses your handle and App Password.',
  },
  mastodon: {
    id: 'mastodon',
    name: 'Mastodon',
    charLimit: 500,
    maxMedia: 4,
    supportedMediaTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    color: '#6364ff',
    badgeBg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    description: 'Fediverse platform. Connect any Mastodon instance with an Access Token.',
  },
};

export interface BlueskyCredentials {
  identifier: string; // handle or email, e.g. user.bsky.social
  appPassword: string; // app-specific password
  serviceUrl?: string; // defaults to https://bsky.social
}

export interface TwitterCredentials {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessSecret: string;
}

export interface LinkedInCredentials {
  accessToken: string;
  personUrn?: string; // e.g. urn:li:person:abcdef
}

export interface MastodonCredentials {
  instanceUrl: string; // e.g. https://mastodon.social
  accessToken: string;
}

export type PlatformCredentials =
  | { platform: 'bluesky'; data: BlueskyCredentials }
  | { platform: 'twitter'; data: TwitterCredentials }
  | { platform: 'linkedin'; data: LinkedInCredentials }
  | { platform: 'mastodon'; data: MastodonCredentials };

export interface SocialAccount {
  id: string;
  platform: PlatformId;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  credentials: Record<string, string>;
  status: 'connected' | 'error' | 'disconnected';
  lastTested?: string;
  errorMessage?: string;
  expiresAt?: string; // when the access token stops working, if known
}

export interface MediaAttachment {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  dataUrl: string; // base64 data url for preview and upload
}

export interface PublishRequest {
  text: string;
  customOverrides?: Partial<Record<PlatformId, string>>;
  media?: MediaAttachment[];
  targetPlatforms: PlatformId[];
}

export interface PlatformPublishResult {
  platform: PlatformId;
  success: boolean;
  postId?: string;
  postUrl?: string;
  /** Set when the user finishes the post by hand; success then means the page was opened. */
  manualUrl?: string;
  error?: string;
  timestamp: string;
}

export interface HistoricalPost {
  id: string;
  createdAt: string;
  text: string;
  mediaCount: number;
  results: PlatformPublishResult[];
}

