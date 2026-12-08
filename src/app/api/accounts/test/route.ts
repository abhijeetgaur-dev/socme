import { NextRequest, NextResponse } from 'next/server';
import { getAccount, saveAccount, maskAccountCredentials } from '@/lib/storage';
import { rejectForeignRequest } from '@/lib/requestGuard';
import { getAdapter } from '@/lib/adapters';
import { PlatformId } from '@/types';

export async function POST(req: NextRequest) {
  const blocked = rejectForeignRequest(req);
  if (blocked) return blocked;

  try {
    const body = await req.json();
    const { platform } = body as { platform: PlatformId };

    if (!platform) {
      return NextResponse.json({ error: 'Platform is required' }, { status: 400 });
    }

    const account = getAccount(platform);
    if (!account) {
      return NextResponse.json(
        { error: `No account configured for ${platform}` },
        { status: 404 }
      );
    }

    const adapter = getAdapter(platform);
    if (!adapter) {
      return NextResponse.json(
        { error: `Adapter for ${platform} not found` },
        { status: 400 }
      );
    }

    const result = await adapter.verify(account.credentials);

    account.status = result.valid ? 'connected' : 'error';
    account.lastTested = new Date().toISOString();
    account.errorMessage = result.valid ? undefined : result.error;
    if (result.valid) {
      account.username = result.username || account.username;
      account.displayName = result.displayName || account.displayName;
      account.avatarUrl = result.avatarUrl || account.avatarUrl;
    }

    saveAccount(account);

    return NextResponse.json({
      success: result.valid,
      account: maskAccountCredentials(account),
      error: result.error,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}

