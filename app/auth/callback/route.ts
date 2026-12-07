import { NextResponse } from 'next/server';
import { requestOrigin, resolveRedirectUri } from '@/lib/config';
import {
  clearStateCookie,
  readStateCookie,
  setSessionCookie,
} from '@/lib/session';
import { exchangeCode, getUserProfile, ZhihuError } from '@/lib/zhihu';
import type { SessionData } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const origin = requestOrigin(request);
  const code = url.searchParams.get('authorization_code') || url.searchParams.get('code');
  const returnedState = url.searchParams.get('state');
  const storedState = readStateCookie();

  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/user?oauth=error&reason=${reason}`, origin));

  if (!code) return fail('missing_code');
  if (returnedState && storedState && returnedState !== storedState) {
    return fail('state_mismatch');
  }

  try {
    const redirectUri = resolveRedirectUri(origin);
    const token = await exchangeCode(code, redirectUri);
    const profile = await getUserProfile(token.accessToken);

    const session: SessionData = {
      token: token.accessToken,
      expiresAt: Date.now() + token.expiresIn * 1000,
      profile,
      stateVerified: Boolean(returnedState),
    };

    const response = NextResponse.redirect(new URL('/user?login=success', origin));
    setSessionCookie(response, session);
    clearStateCookie(response);
    return response;
  } catch (error) {
    const reason =
      error instanceof ZhihuError ? error.code.toLowerCase() : 'oauth_failed';
    console.error('[zhihu-next] oauth callback failed:', reason);
    return fail(reason);
  }
}
