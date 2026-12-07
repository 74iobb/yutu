import { NextResponse } from 'next/server';
import { getConfigStatus, requestOrigin } from '@/lib/config';
import { readSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  const session = readSession();
  const configStatus = getConfigStatus(requestOrigin(request));
  return NextResponse.json(
    {
      ok: true,
      authorized: Boolean(session),
      profile: session?.profile ?? null,
      expiresAt: session?.expiresAt ?? null,
      stateVerified: session?.stateVerified ?? null,
      config: configStatus,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
