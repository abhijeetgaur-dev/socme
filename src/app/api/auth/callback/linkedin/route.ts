import { NextRequest, NextResponse } from 'next/server';
import { linkedinAdapter } from '@/lib/adapters/linkedin';
import { saveAccount, takePendingLinkedIn } from '@/lib/storage';

const MAX_AGE_MS = 15 * 60 * 1000;

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams;
  const back = (params: Record<string, string>) =>
    NextResponse.redirect(
      `http://${req.headers.get('host')}/?${new URLSearchParams({ tab: 'accounts', ...params })}`
    );

  const pending = takePendingLinkedIn();
  if (!pending || pending.state !== query.get('state') || Date.now() - pending.createdAt > MAX_AGE_MS) {
    return back({ error: 'That LinkedIn sign-in expired or did not start here. Please try again.' });
  }

  const code = query.get('code');
  if (!code) {
    return back({
      error: query.get('error_description') || query.get('error') || 'LinkedIn sign-in was cancelled.',
    });
  }

  try {
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: pending.clientId,
        client_secret: pending.clientSecret,
        redirect_uri: pending.redirectUri,
      }),
    });
    const token = await tokenRes.json();
    if (!tokenRes.ok || !token.access_token) {
      return back({ error: `LinkedIn sign-in failed: ${token.error_description || token.error || tokenRes.status}` });
    }

    const credentials = {
      accessToken: token.access_token as string,
      clientId: pending.clientId,
      clientSecret: pending.clientSecret,
    };
    const result = await linkedinAdapter.verify(credentials);
    if (!result.valid) return back({ error: result.error || 'LinkedIn verification failed.' });

    saveAccount({
      id: `linkedin_${Date.now()}`,
      platform: 'linkedin',
      username: result.username,
      displayName: result.displayName,
      avatarUrl: result.avatarUrl,
      credentials,
      status: 'connected',
      lastTested: new Date().toISOString(),
      expiresAt: token.expires_in
        ? new Date(Date.now() + token.expires_in * 1000).toISOString()
        : undefined,
    });
    return back({ connected: 'linkedin' });
  } catch (err: unknown) {
    return back({ error: err instanceof Error ? err.message : String(err) });
  }
}
