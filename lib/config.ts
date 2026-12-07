import 'server-only';

/**
 * 服务端配置。只在 route handler / server 模块中使用。
 * 不要把 app_key、access_secret 加 NEXT_PUBLIC_ 前缀，也不要在客户端组件里 import 本文件。
 */
const env = process.env;

export const config = {
  appId: env.ZHIHU_APP_ID?.trim() || '1719',
  appKey: env.ZHIHU_APP_KEY?.trim() || '',
  accessSecret: env.ZHIHU_ACCESS_SECRET?.trim() || '',
  redirectUri: env.ZHIHU_REDIRECT_URI?.trim() || '',
  sessionSecret:
    env.SESSION_SECRET?.trim() ||
    env.ZHIHU_APP_KEY?.trim() ||
    'dev-only-change-me-zhihu-next',
  allowLocalOAuth: env.ALLOW_LOCAL_OAUTH === '1',
};

export interface ConfigStatus {
  oauth: boolean;
  accessSecret: boolean;
  redirectUri: boolean;
  callbackIsPublic: boolean;
  appId: string;
  effectiveRedirectUri: string;
}

export function isLocalHostname(hostname: string): boolean {
  const value = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    value === 'localhost' ||
    value.endsWith('.localhost') ||
    value === '::1' ||
    value === '0.0.0.0'
  ) {
    return true;
  }
  if (/^127\./.test(value) || /^10\./.test(value) || /^192\.168\./.test(value)) {
    return true;
  }
  const match = value.match(/^172\.(\d{1,3})\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

export function isPublicHttpsUri(uri: string): boolean {
  if (!uri) return false;
  try {
    const parsed = new URL(uri);
    return parsed.protocol === 'https:' && !isLocalHostname(parsed.hostname);
  } catch {
    return false;
  }
}

/** 回调优先用环境变量；未配置时用当前请求 origin，便于首次部署。 */
export function resolveRedirectUri(origin: string): string {
  return config.redirectUri || `${origin}/auth/callback`;
}

export function getConfigStatus(origin?: string): ConfigStatus {
  // 未显式配置时，自动用当前请求域名生成回调；部署后只需在知乎登记同一个地址。
  const callback = config.redirectUri || (origin ? `${origin}/auth/callback` : '');
  return {
    oauth: Boolean(config.appId && config.appKey),
    accessSecret: Boolean(config.accessSecret),
    redirectUri: Boolean(callback),
    callbackIsPublic: isPublicHttpsUri(callback),
    appId: config.appId,
    effectiveRedirectUri: callback,
  };
}

/** 从反向代理 / Vercel 请求里取公网 origin。 */
export function requestOrigin(request: Request): string {
  const requestUrl = new URL(request.url);
  const proto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
    requestUrl.protocol.replace(':', '') ||
    'https';
  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host') ||
    requestUrl.host;
  if (host) return `${proto}://${host}`;
  return requestUrl.origin;
}
