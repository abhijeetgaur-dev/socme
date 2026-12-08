import { connection, NextRequest, NextResponse } from 'next/server';
import { getAllAccounts, saveAccount, deleteAccount, maskAccountCredentials } from '@/lib/storage';
import { rejectForeignRequest } from '@/lib/requestGuard';
import { getAdapter } from '@/lib/adapters';
import { PlatformId, SocialAccount } from '@/types';

export async function GET() {
  await connection(); // read at request time, never at build time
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
  const blocked = rejectForeignRequest(req);
  if (blocked) return blocked;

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

    // Never replace a saved, possibly working, connection with one that failed.
    if (!verifyResult.valid) {
      return NextResponse.json({ success: false, error: verifyResult.error });
    }

    const account: SocialAccount = {
      id: `${platform}_${Date.now()}`,
      platform,
      username: verifyResult.username || 'Connected User',
      displayName: verifyResult.displayName,
      avatarUrl: verifyResult.avatarUrl,
      credentials,
      status: 'connected',
      lastTested: new Date().toISOString(),
    };

    saveAccount(account);

    return NextResponse.json({
      success: true,
      account: maskAccountCredentials(account),
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const blocked = rejectForeignRequest(req);
  if (blocked) return blocked;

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

