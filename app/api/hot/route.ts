import { NextResponse } from 'next/server';
import { handleApiError, jsonError } from '@/lib/api';
import { config } from '@/lib/config';
import { getHotList, ZhihuError } from '@/lib/zhihu';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  if (!config.accessSecret) {
    return jsonError(
      503,
      'MISSING_ACCESS_SECRET',
      '未配置知乎开放平台 Access Secret。热榜与用户数据接口都需要它，请在 developer.zhihu.com/profile 申请后配置 ZHIHU_ACCESS_SECRET。'
    );
  }
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get('limit') ?? '30');
  try {
    const data = await getHotList(limit);
    return NextResponse.json(
      { ok: true, ...data },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (error instanceof ZhihuError && error.code === 'ZHIHU_RATE_LIMITED') {
      return jsonError(
        429,
        'RATE_LIMITED',
        '知乎热榜今日调用额度可能已用完（邀测额度 100 次/日）。请稍后再试。'
      );
    }
    return handleApiError(error);
  }
}
