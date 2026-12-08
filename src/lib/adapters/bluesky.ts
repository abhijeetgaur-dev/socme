import { AppBskyEmbedImages, BskyAgent, RichText } from '@atproto/api';
import { PlatformAdapter, PostContent, VerificationResult, PublishResult } from './types';

export const blueskyAdapter: PlatformAdapter = {
  platform: 'bluesky',

  async verify(credentials: Record<string, string>): Promise<VerificationResult> {
    try {
      const service = credentials.serviceUrl || 'https://bsky.social';
      const agent = new BskyAgent({ service });

      const loginRes = await agent.login({
        identifier: credentials.identifier.trim(),
        password: credentials.appPassword.trim(),
      });

      if (!loginRes.success) {
        return {
          valid: false,
          username: credentials.identifier,
          error: 'Login failed. Please check your handle/email and App Password.',
        };
      }

      const profile = await agent.getProfile({ actor: loginRes.data.did });

      return {
        valid: true,
        username: profile.data.handle,
        displayName: profile.data.displayName || profile.data.handle,
        avatarUrl: profile.data.avatar,
      };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      return {
        valid: false,
        username: credentials.identifier || 'Unknown',
        error: errorMsg.includes('Invalid identifier or password')
          ? 'Invalid identifier or App Password. Check your handle and make sure you created an App Password in Bluesky settings.'
          : errorMsg,
      };
    }
  },

  async publish(content: PostContent, credentials: Record<string, string>): Promise<PublishResult> {
    const service = credentials.serviceUrl || 'https://bsky.social';
    const agent = new BskyAgent({ service });

    const loginRes = await agent.login({
      identifier: credentials.identifier.trim(),
      password: credentials.appPassword.trim(),
    });

    if (!loginRes.success) {
      throw new Error('Failed to authenticate with Bluesky using stored credentials.');
    }

    const rt = new RichText({ text: content.text });
    await rt.detectFacets(agent);

    // Upload media images if provided
    let embed: AppBskyEmbedImages.Main | undefined;
    if (content.media && content.media.length > 0) {
      const uploadedImages = [];
      for (const file of content.media.slice(0, 4)) {
        const uploadRes = await agent.uploadBlob(file.buffer, {
          encoding: file.mimeType,
        });
        uploadedImages.push({
          image: uploadRes.data.blob,
          alt: '',
        });
      }

      embed = {
        $type: 'app.bsky.embed.images',
        images: uploadedImages,
      };
    }

    const postPayload: Parameters<typeof agent.post>[0] = {
      $type: 'app.bsky.feed.post',
      text: rt.text,
      facets: rt.facets,
      createdAt: new Date().toISOString(),
    };

    if (embed) {
      postPayload.embed = embed;
    }

    const res = await agent.post(postPayload);
    const rkey = res.uri.split('/').pop() || '';
    const handle = agent.session?.handle || credentials.identifier;
    const postUrl = `https://bsky.app/profile/${handle}/post/${rkey}`;

    return {
      postId: res.uri,
      postUrl,
    };
  },
};

