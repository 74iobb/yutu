import { NextResponse } from 'next/server';
import { getConfigStatus, requestOrigin } from '@/lib/config';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  const config = getConfigStatus(requestOrigin(request));
  return NextResponse.json(
    {
      ok: true,
      service: 'zhihu-next',
      config: {
        oauth: config.oauth,
        accessSecret: config.accessSecret,
        redirectUri: config.redirectUri,
        callbackIsPublic: config.callbackIsPublic,
        effectiveRedirectUri: config.effectiveRedirectUri,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
