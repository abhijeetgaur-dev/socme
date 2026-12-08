import { PlatformAdapter, PostContent, VerificationResult, PublishResult } from './types';

export const mastodonAdapter: PlatformAdapter = {
  platform: 'mastodon',

  async verify(credentials: Record<string, string>): Promise<VerificationResult> {
    const rawInstance = credentials.instanceUrl?.trim();
    const token = credentials.accessToken?.trim();

    if (!rawInstance || !token) {
      return {
        valid: false,
        username: 'Unknown',
        error: 'Missing Mastodon Instance URL or Access Token.',
      };
    }

    const instance = rawInstance.replace(/\/+$/, '');

    try {
      const res = await fetch(`${instance}/api/v1/accounts/verify_credentials`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        return {
          valid: false,
          username: 'Unknown',
          error: `Authentication failed (${res.status}): Make sure your token and instance URL are correct.`,
        };
      }

      const account = await res.json();
      return {
        valid: true,
        username: `@${account.acct}@${new URL(instance).hostname}`,
        displayName: account.display_name || account.username,
        avatarUrl: account.avatar,
      };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      return {
        valid: false,
        username: 'Unknown',
        error: `Could not reach Mastodon instance: ${errorMsg}`,
      };
    }
  },

  async publish(content: PostContent, credentials: Record<string, string>): Promise<PublishResult> {
    const instance = credentials.instanceUrl?.trim().replace(/\/+$/, '');
    const token = credentials.accessToken?.trim();

    if (!instance || !token) {
      throw new Error('Mastodon instance URL and Access Token are required.');
    }

    const mediaIds: string[] = [];

    // Media upload
    if (content.media && content.media.length > 0) {
      for (const item of content.media.slice(0, 4)) {
        const formData = new FormData();
        const blob = new Blob([new Uint8Array(item.buffer)], { type: item.mimeType });
        formData.append('file', blob, item.fileName || 'attachment.png');

        const uploadRes = await fetch(`${instance}/api/v2/media`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (!uploadRes.ok) {
          throw new Error(`Mastodon image upload failed (${uploadRes.status}). Check the token has the write:media scope.`);
        } else {
          const mediaData = await uploadRes.json();
          if (mediaData.id) {
            mediaIds.push(mediaData.id);
          }
        }
      }
    }

    const payload: { status: string; media_ids?: string[] } = {
      status: content.text,
    };

    if (mediaIds.length > 0) {
      payload.media_ids = mediaIds;
    }

    const postRes = await fetch(`${instance}/api/v1/statuses`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!postRes.ok) {
      const errText = await postRes.text();
      throw new Error(`Mastodon status creation failed (${postRes.status}): ${errText}`);
    }

    const postData = await postRes.json();
    return {
      postId: postData.id,
      postUrl: postData.url,
    };
  },
};

