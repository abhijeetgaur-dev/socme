import { NextRequest, NextResponse } from 'next/server';
import { getAllAccounts, getAccount, saveAccount, deleteAccount, maskAccountCredentials } from '@/lib/storage';
import { getAdapter } from '@/lib/adapters';
import { PlatformId, SocialAccount } from '@/types';

export async function GET() {
  try {
    const accounts = getAllAccounts();
    const masked = accounts.map(maskAccountCredentials);
    return NextResponse.json({ accounts: masked });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { platform, credentials } = body as {
      platform: PlatformId;
      credentials: Record<string, string>;
    };

    if (!platform || !credentials) {
      return NextResponse.json(
        { error: 'Platform and credentials are required.' },
        { status: 400 }
      );
    }

    const adapter = getAdapter(platform);
    if (!adapter) {
      return NextResponse.json(
        { error: `Platform ${platform} is not supported.` },
        { status: 400 }
      );
    }

    // Verify credentials immediately
    const verifyResult = await adapter.verify(credentials);

    const account: SocialAccount = {
      id: `${platform}_${Date.now()}`,
      platform,
      username: verifyResult.username || 'Connected User',
      displayName: verifyResult.displayName,
      avatarUrl: verifyResult.avatarUrl,
      credentials,
      status: verifyResult.valid ? 'connected' : 'error',
      lastTested: new Date().toISOString(),
      errorMessage: verifyResult.valid ? undefined : verifyResult.error,
    };

    saveAccount(account);

    return NextResponse.json({
      success: verifyResult.valid,
      account: maskAccountCredentials(account),
      error: verifyResult.error,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get('platform') as PlatformId;

    if (!platform) {
      return NextResponse.json(
        { error: 'Platform query parameter is required.' },
        { status: 400 }
      );
    }

    deleteAccount(platform);
    return NextResponse.json({ success: true, message: `Disconnected ${platform}` });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}

