import { NextResponse } from 'next/server';
import { handleApiError, jsonError } from '@/lib/api';
import { readSession } from '@/lib/session';
import { getUserFollowees } from '@/lib/zhihu';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  const session = readSession();
  if (!session) {
    return jsonError(401, 'LOGIN_REQUIRED', '请先完成知乎账号授权');
  }
  const url = new URL(request.url);
  const offset = url.searchParams.get('offset') || '0';
  const limit = Number(url.searchParams.get('limit') || '20');
  try {
    const data = await getUserFollowees(session.token, offset, limit);
    return NextResponse.json(
      { ok: true, ...data },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
