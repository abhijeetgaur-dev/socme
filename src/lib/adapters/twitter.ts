import { TwitterApi } from 'twitter-api-v2';
import { PlatformAdapter, PostContent, VerificationResult, PublishResult } from './types';

export const twitterAdapter: PlatformAdapter = {
  platform: 'twitter',

  async verify(credentials: Record<string, string>): Promise<VerificationResult> {
    try {
      const client = new TwitterApi({
        appKey: credentials.apiKey.trim(),
        appSecret: credentials.apiSecret.trim(),
        accessToken: credentials.accessToken.trim(),
        accessSecret: credentials.accessSecret.trim(),
      });

      const user = await client.v2.me({
        'user.fields': ['profile_image_url', 'name', 'username'],
      });

      if (!user.data) {
        return {
          valid: false,
          username: 'Unknown',
          error: 'Could not fetch user details from X (Twitter) API.',
        };
      }

      return {
        valid: true,
        username: `@${user.data.username}`,
        displayName: user.data.name,
        avatarUrl: user.data.profile_image_url,
      };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      return {
        valid: false,
        username: 'Unknown',
        error: errorMsg.includes('401')
          ? 'Invalid API Keys or Access Tokens. Please double check your credentials.'
          : errorMsg.includes('403')
          ? 'Access Forbidden (403). Make sure your Twitter App has "Read and Write" permissions enabled in the Developer Portal, and regenerate your Access Tokens after changing permissions.'
          : errorMsg,
      };
    }
  },

  async publish(content: PostContent, credentials: Record<string, string>): Promise<PublishResult> {
    const client = new TwitterApi({
      appKey: credentials.apiKey.trim(),
      appSecret: credentials.apiSecret.trim(),
      accessToken: credentials.accessToken.trim(),
      accessSecret: credentials.accessSecret.trim(),
    });

    const mediaIds: string[] = [];
    if (content.media && content.media.length > 0) {
      for (const file of content.media.slice(0, 4)) {
        const mediaId = await client.v1.uploadMedia(file.buffer, {
          mimeType: file.mimeType,
        });
        mediaIds.push(mediaId);
      }
    }

    const tweetPayload: {
      text: string;
      media?: { media_ids: [string] | [string, string] | [string, string, string] | [string, string, string, string] };
    } = {
      text: content.text,
    };

    if (mediaIds.length > 0) {
      tweetPayload.media = {
        media_ids: mediaIds as unknown as [string],
      };
    }

    const tweet = await client.v2.tweet(tweetPayload);
    const postId = tweet.data.id;
    const postUrl = `https://x.com/i/status/${postId}`;

    return {
      postId,
      postUrl,
    };
  },
};

