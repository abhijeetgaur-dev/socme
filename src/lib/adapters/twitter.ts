import { ApiResponseError, EUploadMimeType, TwitterApi } from 'twitter-api-v2';
import { PlatformAdapter, PostContent, VerificationResult, PublishResult } from './types';

const FIELDS = ['apiKey', 'apiSecret', 'accessToken', 'accessSecret'] as const;

function createClient(credentials: Record<string, string>): TwitterApi {
  const missing = FIELDS.filter((f) => !credentials[f]?.trim());
  if (missing.length > 0) {
    throw new Error('All four X keys are required.');
  }
  return new TwitterApi({
    appKey: credentials.apiKey.trim(),
    appSecret: credentials.apiSecret.trim(),
    accessToken: credentials.accessToken.trim(),
    accessSecret: credentials.accessSecret.trim(),
  });
}

function describeError(err: unknown): string {
  if (!(err instanceof ApiResponseError)) {
    return err instanceof Error ? err.message : String(err);
  }
  const detail = err.data?.detail || err.data?.title || err.message;
  switch (err.code) {
    case 401:
      return 'X rejected these keys (401). Check that all four come from the same app and have no missing characters.';
    case 402:
      return 'Your X developer account is out of credits (402). Add credits at console.x.com.';
    case 403:
      return `X refused this (403): ${detail} If it mentions permissions, set the app to "Read and write", then regenerate the Access Token and Secret. Old tokens stay read-only.`;
    case 429:
      return 'X rate limit reached (429). Wait a few minutes and try again.';
    default:
      return `X error (${err.code}): ${detail}`;
  }
}

export const twitterAdapter: PlatformAdapter = {
  platform: 'twitter',

  async verify(credentials): Promise<VerificationResult> {
    try {
      const user = await createClient(credentials).v2.me({
        'user.fields': ['profile_image_url', 'name', 'username'],
      });
      return {
        valid: true,
        username: `@${user.data.username}`,
        displayName: user.data.name,
        avatarUrl: user.data.profile_image_url,
      };
    } catch (err: unknown) {
      return { valid: false, username: 'Unknown', error: describeError(err) };
    }
  },

  async publish(content: PostContent, credentials): Promise<PublishResult> {
    try {
      const client = createClient(credentials);
      const mediaIds: string[] = [];
      for (const file of (content.media ?? []).slice(0, 4)) {
        // The v1.1 upload endpoint was shut down in 2025; v2 is the only one left.
        mediaIds.push(
          await client.v2.uploadMedia(file.buffer, {
            media_type: file.mimeType as EUploadMimeType,
          })
        );
      }

      const tweet = await client.v2.tweet({
        text: content.text,
        ...(mediaIds.length > 0 && { media: { media_ids: mediaIds as [string] } }),
      });
      return { postId: tweet.data.id, postUrl: `https://x.com/i/status/${tweet.data.id}` };
    } catch (err: unknown) {
      throw new Error(describeError(err));
    }
  },
};
