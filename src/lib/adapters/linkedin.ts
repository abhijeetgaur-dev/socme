import { PlatformAdapter, PostContent, VerificationResult, PublishResult } from './types';

const API = 'https://api.linkedin.com/v2';

function requireToken(credentials: Record<string, string>): string {
  const token = credentials.accessToken?.trim();
  if (!token) throw new Error('LinkedIn is not authorized yet. Use "Connect with LinkedIn".');
  if (token.startsWith('WPL_AP')) {
    throw new Error(
      'That is your app\'s Client Secret, not an access token. Put it in the Client Secret field and use "Connect with LinkedIn".'
    );
  }
  return token;
}

async function describeError(res: Response, action: string): Promise<string> {
  if (res.status === 401) {
    return 'LinkedIn rejected the access token (401). It has expired or been revoked, so reconnect LinkedIn. Tokens last about 60 days.';
  }
  if (res.status === 403) {
    return `LinkedIn refused to ${action} (403). Add both "Share on LinkedIn" and "Sign In with LinkedIn using OpenID Connect" under your app's Products tab, then reconnect.`;
  }
  if (res.status === 429) return 'LinkedIn daily limit reached (429). Try again tomorrow.';
  const body = await res.text();
  let message = body;
  try {
    message = JSON.parse(body).message || body;
  } catch {
    // not JSON
  }
  return `LinkedIn could not ${action} (${res.status}): ${message.slice(0, 300)}`;
}

async function fetchProfile(token: string) {
  const res = await fetch(`${API}/userinfo`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await describeError(res, 'read your profile'));
  return (await res.json()) as { sub: string; name?: string; email?: string; picture?: string };
}

async function uploadImage(
  token: string,
  owner: string,
  file: NonNullable<PostContent['media']>[number]
): Promise<string> {
  const registerRes = await fetch(`${API}/assets?action=registerUpload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
        owner,
        serviceRelationships: [
          { relationshipType: 'OWNER', identifier: 'urn:li:userGeneratedContent' },
        ],
      },
    }),
  });
  if (!registerRes.ok) throw new Error(await describeError(registerRes, 'upload the image'));

  const { value } = await registerRes.json();
  const uploadUrl =
    value?.uploadMechanism?.['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest']
      ?.uploadUrl;
  if (!uploadUrl || !value?.asset) throw new Error('LinkedIn did not return an image upload URL.');

  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': file.mimeType },
    body: new Uint8Array(file.buffer),
  });
  if (!uploadRes.ok) throw new Error(await describeError(uploadRes, 'upload the image'));
  return value.asset;
}

export const linkedinAdapter: PlatformAdapter = {
  platform: 'linkedin',

  async verify(credentials): Promise<VerificationResult> {
    try {
      const user = await fetchProfile(requireToken(credentials));
      return {
        valid: true,
        username: user.name || user.email || 'LinkedIn User',
        displayName: user.name,
        avatarUrl: user.picture,
      };
    } catch (err: unknown) {
      return {
        valid: false,
        username: 'Unknown',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },

  async publish(content: PostContent, credentials): Promise<PublishResult> {
    const token = requireToken(credentials);
    const author = `urn:li:person:${(await fetchProfile(token)).sub}`;

    // A failed upload aborts the post: publishing without its image is worse
    // than not publishing, because it cannot be undone from here.
    const media = [];
    for (const file of (content.media ?? []).slice(0, 9)) {
      media.push({ status: 'READY', media: await uploadImage(token, author, file) });
    }

    const res = await fetch(`${API}/ugcPosts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text: content.text },
            shareMediaCategory: media.length > 0 ? 'IMAGE' : 'NONE',
            ...(media.length > 0 && { media }),
          },
        },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
      }),
    });
    if (!res.ok) throw new Error(await describeError(res, 'publish the post'));

    const urn = res.headers.get('x-restli-id') || '';
    return {
      postId: urn,
      postUrl: urn ? `https://www.linkedin.com/feed/update/${encodeURIComponent(urn)}` : '',
    };
  },
};
