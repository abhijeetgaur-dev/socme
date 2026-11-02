import { PlatformAdapter, PostContent, VerificationResult, PublishResult } from './types';

export const linkedinAdapter: PlatformAdapter = {
  platform: 'linkedin',

  async verify(credentials: Record<string, string>): Promise<VerificationResult> {
    const token = credentials.accessToken?.trim();
    if (!token) {
      return {
        valid: false,
        username: 'Unknown',
        error: 'Missing LinkedIn Access Token.',
      };
    }

    try {
      const response = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          valid: false,
          username: 'Unknown',
          error: `LinkedIn authentication failed (${response.status}): ${errorText}`,
        };
      }

      const user = await response.json();
      const personId = user.sub || user.id;
      const urn = personId?.startsWith('urn:li:person:')
        ? personId
        : `urn:li:person:${personId}`;

      return {
        valid: true,
        username: user.name || user.email || 'LinkedIn User',
        displayName: user.name,
        avatarUrl: user.picture,
      };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      return {
        valid: false,
        username: 'Unknown',
        error: `Could not connect to LinkedIn API: ${errorMsg}`,
      };
    }
  },

  async publish(content: PostContent, credentials: Record<string, string>): Promise<PublishResult> {
    const token = credentials.accessToken?.trim();
    if (!token) {
      throw new Error('LinkedIn Access Token is required.');
    }

    // Step 1: Ensure we have author URN
    let authorUrn = credentials.personUrn?.trim();
    if (!authorUrn) {
      const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!userRes.ok) {
        throw new Error('Could not retrieve LinkedIn user identity.');
      }
      const user = await userRes.json();
      const sub = user.sub || user.id;
      authorUrn = sub.startsWith('urn:li:person:') ? sub : `urn:li:person:${sub}`;
    }

    // Step 2: Handle media uploads if present
    const mediaAssets: { status: string; media: string; title?: { text: string } }[] = [];

    if (content.media && content.media.length > 0) {
      for (const item of content.media.slice(0, 9)) {
        // Register upload
        const registerRes = await fetch('https://api.linkedin.com/v2/assets?action=registerUpload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            registerUploadRequest: {
              recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
              owner: authorUrn,
              serviceRelationships: [
                {
                  relationshipType: 'OWNER',
                  identifier: 'urn:li:userGeneratedContent',
                },
              ],
            },
          }),
        });

        if (!registerRes.ok) {
          console.warn('Failed to register LinkedIn asset upload, falling back to text-only.');
          continue;
        }

        const registerData = await registerRes.json();
        const uploadUrl =
          registerData.value?.uploadMechanism?.[
            'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'
          ]?.uploadUrl;
        const assetUrn = registerData.value?.asset;

        if (uploadUrl && assetUrn) {
          // Upload binary
          const uploadRes = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': item.mimeType,
            },
            body: new Uint8Array(item.buffer),
          });

          if (uploadRes.ok) {
            mediaAssets.push({
              status: 'READY',
              media: assetUrn,
              title: { text: item.fileName || 'Attached image' },
            });
          }
        }
      }
    }

    // Step 3: Create UGC Post
    const shareContent: any = {
      shareCommentary: {
        text: content.text,
      },
      shareMediaCategory: mediaAssets.length > 0 ? 'IMAGE' : 'NONE',
    };

    if (mediaAssets.length > 0) {
      shareContent.media = mediaAssets;
    }

    const payload = {
      author: authorUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': shareContent,
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    const postRes = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(payload),
    });

    if (!postRes.ok) {
      const errText = await postRes.text();
      throw new Error(`LinkedIn publishing error (${postRes.status}): ${errText}`);
    }

    const postUrn = postRes.headers.get('x-restli-id') || 'published';
    const postUrl = `https://www.linkedin.com/feed/update/${encodeURIComponent(postUrn)}`;

    return {
      postId: postUrn,
      postUrl,
    };
  },
};

