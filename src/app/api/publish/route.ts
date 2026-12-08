import { NextRequest, NextResponse } from 'next/server';
import { getAccount, savePost } from '@/lib/storage';
import { rejectForeignRequest } from '@/lib/requestGuard';
import { getAdapter } from '@/lib/adapters';
import { countChars, textFor } from '@/lib/textLength';
import { PLATFORMS, PlatformId, PlatformPublishResult, HistoricalPost, PublishRequest } from '@/types';

export async function POST(req: NextRequest) {
  const blocked = rejectForeignRequest(req);
  if (blocked) return blocked;

  try {
    const body: PublishRequest = await req.json();
    const { text, customOverrides = {}, media = [], targetPlatforms: requested = [] } = body;
    const targetPlatforms = [...new Set(requested)].filter((p) => p in PLATFORMS);

    if (targetPlatforms.length === 0) {
      return NextResponse.json(
        { error: 'Please select at least one social media platform.' },
        { status: 400 }
      );
    }

    const empty = targetPlatforms.some((p) => !textFor(p, text, customOverrides)?.trim());
    if (empty && media.length === 0) {
      return NextResponse.json(
        { error: 'Post must contain text or at least one media attachment.' },
        { status: 400 }
      );
    }

    // Process media buffers once
    const parsedMedia = (media || []).map((m) => {
      let buffer: Buffer;
      if (m.dataUrl.includes('base64,')) {
        const base64Data = m.dataUrl.split('base64,')[1];
        buffer = Buffer.from(base64Data, 'base64');
      } else {
        buffer = Buffer.from(m.dataUrl);
      }
      return {
        buffer,
        mimeType: m.mimeType,
        fileName: m.fileName,
      };
    });

    // Run broadcasts concurrently
    const publishPromises = targetPlatforms.map(async (platform: PlatformId): Promise<PlatformPublishResult> => {
      const timestamp = new Date().toISOString();
      const account = getAccount(platform);

      if (!account || !account.credentials) {
        return {
          platform,
          success: false,
          error: `Account for ${PLATFORMS[platform]?.name || platform} is not connected or configured.`,
          timestamp,
        };
      }

      const platformText = textFor(platform, text, customOverrides);

      // Character limit check
      const config = PLATFORMS[platform];
      const length = countChars(platform, platformText);
      if (length > config.charLimit) {
        return {
          platform,
          success: false,
          error: `Content length (${length}) exceeds ${config.name} limit of ${config.charLimit} characters.`,
          timestamp,
        };
      }

      const adapter = getAdapter(platform);
      if (!adapter) {
        return {
          platform,
          success: false,
          error: `No adapter available for platform: ${platform}`,
          timestamp,
        };
      }

      try {
        const res = await adapter.publish(
          {
            text: platformText,
            media: parsedMedia,
          },
          account.credentials
        );

        return {
          platform,
          success: true,
          postId: res.postId,
          postUrl: res.postUrl,
          timestamp,
        };
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        return {
          platform,
          success: false,
          error: errorMsg,
          timestamp,
        };
      }
    });

    const results = await Promise.all(publishPromises);

    // Save to post history
    const historicalRecord: HistoricalPost = {
      id: `post_${Date.now()}`,
      createdAt: new Date().toISOString(),
      text: text || textFor(targetPlatforms[0], text, customOverrides),
      mediaCount: media.length,
      results,
    };

    savePost(historicalRecord);

    const anySuccess = results.some((r) => r.success);

    return NextResponse.json({
      success: anySuccess,
      results,
      post: historicalRecord,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}

