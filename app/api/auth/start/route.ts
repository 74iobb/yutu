import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  config,
  isLocalHostname,
  isPublicHttpsUri,
  requestOrigin,
  resolveRedirectUri,
} from '@/lib/config';
import { setStateCookie } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  const origin = requestOrigin(request);
  const redirectUri = resolveRedirectUri(origin);
  const backToHome = (reason: string) =>
    NextResponse.redirect(new URL(`/user?oauth=error&reason=${reason}`, origin));

  if (!config.appId || !config.appKey) {
    return backToHome('missing_app_key');
  }
  try {
    const parsed = new URL(redirectUri);
    const local = isLocalHostname(parsed.hostname);
    if (local && !config.allowLocalOAuth) {
      return backToHome('deployment_required');
    }
    if (!local && !isPublicHttpsUri(redirectUri)) {
      return backToHome('redirect_uri_invalid');
    }
  } catch {
    return backToHome('redirect_uri_invalid');
  }

  const state = randomBytes(24).toString('base64url');
  const authorize = new URL('https://openapi.zhihu.com/authorize');
  authorize.searchParams.set('redirect_uri', redirectUri);
  authorize.searchParams.set('app_id', config.appId);
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('state', state);

  const response = NextResponse.redirect(authorize);
  setStateCookie(response, state);
  return response;
}
