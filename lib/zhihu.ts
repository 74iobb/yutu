import 'server-only';

import { config } from './config';
import type {
  ContentData,
  ContentItem,
  FolloweeData,
  FolloweeItem,
  HotItem,
  HotListData,
  PageResult,
  Paging,
  ZhihuProfile,
} from './types';

const OPEN_API = 'https://developer.zhihu.com';
const OAUTH_API = 'https://openapi.zhihu.com';

export class ZhihuError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = 'ZHIHU_REQUEST_FAILED') {
    super(message);
    this.name = 'ZhihuError';
    this.status = status;
    this.code = code;
  }
}

function requireAccessSecret(): string {
  if (!config.accessSecret) {
    throw new ZhihuError(
      '未配置知乎开放平台 Access Secret。请在 https://developer.zhihu.com/profile 申请后写入 ZHIHU_ACCESS_SECRET。',
      503,
      'MISSING_ACCESS_SECRET'
    );
  }
  return config.accessSecret;
}

function requestHeaders(oauthToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${requireAccessSecret()}`,
    'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
    'Content-Type': 'application/json',
  };
  if (oauthToken) headers['X-OAuth-Token'] = oauthToken;
  return headers;
}

function successCode(code: unknown): boolean {
  if (code === undefined || code === null) return true;
  const value = Number(code);
  return value === 0 || value === 20000;
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new ZhihuError('知乎接口返回了无法解析的响应', 502, 'BAD_RESPONSE');
  }
}

function errorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const record = payload as Record<string, unknown>;
  const data = record.Data ?? record.data;
  if (typeof data === 'string') return data.slice(0, 200);
  if (data && typeof data === 'object') {
    const message = (data as Record<string, unknown>).message;
    if (typeof message === 'string') return message.slice(0, 200);
  }
  const message = record.Message ?? record.message;
  return typeof message === 'string' ? message.slice(0, 200) : fallback;
}

async function getData<T>(url: string, oauthToken?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: requestHeaders(oauthToken),
      cache: 'no-store',
    });
  } catch {
    throw new ZhihuError('无法连接知乎开放平台，请稍后重试', 502, 'NETWORK_ERROR');
  }

  const payload = await parseJson(response);
  const record = (payload ?? {}) as Record<string, unknown>;
  const code = record.Code ?? record.code;
  if (!response.ok || !successCode(code)) {
    const status = response.status === 401 || response.status === 403 ? 401 : response.status || 502;
    throw new ZhihuError(
      errorMessage(payload, `知乎接口请求失败（HTTP ${response.status}）`),
      status,
      status === 401 ? 'ZHIHU_AUTH_FAILED' : status === 429 ? 'ZHIHU_RATE_LIMITED' : 'ZHIHU_REQUEST_FAILED'
    );
  }
  return (record.Data ?? record.data ?? record) as T;
}

/* ------------------------------ 热榜 ------------------------------ */

let hotCache: { at: number; data: HotListData } | null = null;
const HOT_TTL_MS = 60_000;

export async function getHotList(limit: number): Promise<{
  total: number;
  items: HotItem[];
  cachedAt: string;
  cached: boolean;
}> {
  const safeLimit = Math.min(30, Math.max(1, Math.trunc(limit) || 30));
  if (hotCache && Date.now() - hotCache.at < HOT_TTL_MS) {
    return {
      total: hotCache.data.Total ?? hotCache.data.Items?.length ?? 0,
      items: hotCache.data.Items ?? [],
      cachedAt: new Date(hotCache.at).toISOString(),
      cached: true,
    };
  }

  const data = await getData<HotListData>(
    `${OPEN_API}/api/v1/content/hot_list?Limit=${safeLimit}`
  );
  const normalized: HotListData = {
    Total: Number(data?.Total) || data?.Items?.length || 0,
    Items: Array.isArray(data?.Items) ? data.Items : [],
  };
  hotCache = { at: Date.now(), data: normalized };
  return {
    total: normalized.Total,
    items: normalized.Items,
    cachedAt: new Date(hotCache.at).toISOString(),
    cached: false,
  };
}

/* ---------------------------- 用户资料 ---------------------------- */

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

export function normalizeProfile(payload: unknown): ZhihuProfile | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  const source =
    (record.data as Record<string, unknown> | undefined) ??
    (record.Data as Record<string, unknown> | undefined) ??
    (record.user as Record<string, unknown> | undefined) ??
    record;
  if (!source || typeof source !== 'object') return null;
  const name = firstString(source.name, source.Fullname, source.fullname);
  const avatarUrl = firstString(
    source.avatar_url,
    source.AvatarUrl,
    source.avatarUrl,
    source.avatar
  );
  const headline = firstString(source.headline, source.Headline);
  const url = firstString(source.url, source.Url);
  if (!name && !avatarUrl && !headline && !url) return null;
  return { name, avatarUrl, headline, url };
}

export async function getUserProfile(oauthToken: string): Promise<ZhihuProfile | null> {
  try {
    const data = await getData<unknown>(`${OAUTH_API}/user`, oauthToken);
    return normalizeProfile(data);
  } catch {
    // 官方文档对 /user 没有正式 schema；失败不阻断登录，页面用「已授权用户」兜底。
    return null;
  }
}

/* -------------------------- 创作 / 关注 -------------------------- */

function normalizePaging(value: unknown): Paging | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const next = record.NextOffset;
  return {
    IsEnd: typeof record.IsEnd === 'boolean' ? record.IsEnd : undefined,
    NextOffset:
      typeof next === 'string' || typeof next === 'number' || next === null
        ? next
        : undefined,
  };
}

export async function getUserContents(
  oauthToken: string,
  offset: string,
  limit: number
): Promise<PageResult<ContentItem>> {
  const query = new URLSearchParams({
    ContentType: 'all',
    Offset: offset || '0',
    Limit: String(Math.min(50, Math.max(1, Math.trunc(limit) || 20))),
    SortField: 'ts',
    SortOrder: 'desc',
  });
  const data = await getData<ContentData>(
    `${OPEN_API}/api/v1/user/contents?${query.toString()}`,
    oauthToken
  );
  return {
    items: Array.isArray(data?.Items) ? data.Items : [],
    paging: normalizePaging(data?.Paging),
  };
}

export async function getUserFollowees(
  oauthToken: string,
  offset: string,
  limit: number
): Promise<PageResult<FolloweeItem>> {
  const query = new URLSearchParams({
    Offset: offset || '0',
    Limit: String(Math.min(50, Math.max(1, Math.trunc(limit) || 20))),
  });
  const data = await getData<FolloweeData>(
    `${OPEN_API}/api/v1/user/followees?${query.toString()}`,
    oauthToken
  );
  return {
    items: Array.isArray(data?.Items) ? data.Items : [],
    paging: normalizePaging(data?.Paging),
  };
}

/* ---------------------------- OAuth ---------------------------- */

export interface TokenResult {
  accessToken: string;
  expiresIn: number;
}

export async function exchangeCode(
  code: string,
  redirectUri: string
): Promise<TokenResult> {
  if (!config.appKey) {
    throw new ZhihuError('未配置知乎 OAuth App Key', 503, 'MISSING_APP_KEY');
  }
  const form = new URLSearchParams({
    app_id: config.appId,
    app_key: config.appKey,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code,
  });

  let response: Response;
  try {
    response = await fetch(`${OAUTH_API}/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      cache: 'no-store',
    });
  } catch {
    throw new ZhihuError('无法连接知乎 OAuth 服务', 502, 'NETWORK_ERROR');
  }
  const payload = await parseJson(response);
  const record = (payload ?? {}) as Record<string, unknown>;
  const nested =
    (record.data as Record<string, unknown> | undefined) ??
    (record.Data as Record<string, unknown> | undefined) ??
    {};
  const token = firstString(
    record.access_token,
    nested.access_token,
    record.accessToken
  );
  if (!response.ok || !token) {
    throw new ZhihuError(
      errorMessage(payload, '未获得知乎 OAuth access token'),
      401,
      'OAUTH_TOKEN_FAILED'
    );
  }
  const rawExpires = record.expires_in ?? nested.expires_in;
  const expiresIn = Number(rawExpires);
  return {
    accessToken: token,
    expiresIn: Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600,
  };
}
