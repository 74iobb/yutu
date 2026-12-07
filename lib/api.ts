import 'server-only';

import { NextResponse } from 'next/server';
import { ZhihuError } from './zhihu';

export function jsonError(
  status: number,
  code: string,
  message: string
): NextResponse {
  return NextResponse.json(
    { ok: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } }
  );
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZhihuError) {
    return jsonError(error.status, error.code, error.message);
  }
  const message = error instanceof Error ? error.message : '服务器内部错误';
  console.error('[zhihu-next]', message);
  return jsonError(500, 'INTERNAL_ERROR', '服务器内部错误，请稍后重试');
}
