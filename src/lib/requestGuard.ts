import { NextRequest, NextResponse } from 'next/server';

const LOCAL_HOST =
  /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

/**
 * This app has no login, so without this check any website open in the same
 * browser could POST to it and publish as the user. Returns a 403 to send, or
 * null when the request comes from SocMe's own page.
 */
export function rejectForeignRequest(req: NextRequest): NextResponse | null {
  const host = req.headers.get('host') ?? '';
  const origin = req.headers.get('origin');
  let sameOrigin = true;
  if (origin) {
    try {
      sameOrigin = new URL(origin).host === host;
    } catch {
      sameOrigin = false; // e.g. "null" from a sandboxed frame
    }
  }
  const crossSite = req.headers.get('sec-fetch-site') === 'cross-site';
  if (LOCAL_HOST.test(host) && sameOrigin && !crossSite) return null;
  return NextResponse.json({ error: 'Request blocked: not from SocMe.' }, { status: 403 });
}
