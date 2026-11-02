import { NextRequest, NextResponse } from 'next/server';
import { getAdapter } from '@/lib/adapters';
import { saveAccount, maskAccountCredentials } from '@/lib/storage';
import { SocialAccount } from '@/types';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const errorDescription = url.searchParams.get('error_description');

  const origin = url.origin;
  const redirectUri = `${origin}/api/auth/callback/linkedin`;

  if (error || !code) {
    const message = errorDescription || error || 'Authorization was cancelled or failed.';
    return NextResponse.redirect(`${origin}/?tab=accounts&error=${encodeURIComponent(message)}`);
  }

  // Retrieve stored temporary client credentials or cookies if available
  // Or check if credentials were sent via state
  const state = url.searchParams.get('state');
  let clientId = '';
  let clientSecret = '';

  if (state) {
    try {
      const decoded = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));
      clientId = decoded.clientId || '';
      clientSecret = decoded.clientSecret || '';
    } catch {
      // ignore
    }
  }

  if (!clientId || !clientSecret) {
    // Return friendly page explaining how to complete token exchange or manual entry
    return NextResponse.json(
      {
        error: 'Missing LinkedIn Client ID or Client Secret to complete token exchange.',
        hint: 'Use the 1-Click Connect button from the SocMe Accounts page with your Client ID & Secret filled in.',
      },
      { status: 400 }
    );
  }

  try {
    // Exchange authorization code for access token
    const tokenParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    });

    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenParams.toString(),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      return NextResponse.redirect(
        `${origin}/?tab=accounts&error=${encodeURIComponent('Token exchange failed: ' + errText)}`
      );
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // Verify token with adapter
    const adapter = getAdapter('linkedin');
    if (!adapter) {
      throw new Error('LinkedIn adapter not available');
    }

    const verifyResult = await adapter.verify({ accessToken });

    const account: SocialAccount = {
      id: `linkedin_${Date.now()}`,
      platform: 'linkedin',
      username: verifyResult.username || 'LinkedIn User',
      displayName: verifyResult.displayName,
      avatarUrl: verifyResult.avatarUrl,
      credentials: {
        accessToken,
        clientId,
        clientSecret,
      },
      status: verifyResult.valid ? 'connected' : 'error',
      lastTested: new Date().toISOString(),
      errorMessage: verifyResult.valid ? undefined : verifyResult.error,
    };

    saveAccount(account);

    return NextResponse.redirect(`${origin}/?tab=accounts&connected=linkedin`);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return NextResponse.redirect(
      `${origin}/?tab=accounts&error=${encodeURIComponent(errorMsg)}`
    );
  }
}

