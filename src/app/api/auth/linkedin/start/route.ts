import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { rejectForeignRequest } from '@/lib/requestGuard';
import { getAccount, savePendingLinkedIn } from '@/lib/storage';

/** Begins LinkedIn sign-in. The client secret stays on this machine. */
export async function POST(req: NextRequest) {
  const blocked = rejectForeignRequest(req);
  if (blocked) return blocked;

  const body = (await req.json()) as { clientId?: string; clientSecret?: string };
  const saved = getAccount('linkedin')?.credentials;
  const clientId = body.clientId?.trim() || saved?.clientId;
  const clientSecret = body.clientSecret?.trim() || saved?.clientSecret;
  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'Client ID and Client Secret are required.' }, { status: 400 });
  }

  // Use the address in the browser's bar, not req.url: the dev server binds to
  // 0.0.0.0 and reports that as its origin, which LinkedIn rejects.
  const redirectUri = `http://${req.headers.get('host')}/api/auth/callback/linkedin`;
  const state = randomBytes(24).toString('hex');
  savePendingLinkedIn({ state, clientId, clientSecret, redirectUri, createdAt: Date.now() });

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'openid profile email w_member_social',
    state,
  });
  return NextResponse.json({
    url: `https://www.linkedin.com/oauth/v2/authorization?${params.toString().replace(/\+/g, '%20')}`,
  });
}
