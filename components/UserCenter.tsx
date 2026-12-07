'use client';

import { useEffect, useState } from 'react';
import ContentPanel from './ContentPanel';
import FolloweePanel from './FolloweePanel';
import SetupNotice from './SetupNotice';
import type { MeResponseData } from '@/lib/types';
import { initialOf } from '@/lib/format';

type TabKey = 'contents' | 'followees';

const ERROR_TEXT: Record<string, string> = {
  missing_app_key: '未配置知乎 OAuth App Key，无法发起授权。',
  deployment_required: '本地地址无法完成知乎登录。请先部署到公网 HTTPS，并登记回调地址。',
  redirect_uri_invalid: '回调地址不是公网 HTTPS 地址，请检查 ZHIHU_REDIRECT_URI。',
  missing_code: '授权回调缺少 authorization_code，请重新登录。',
  state_mismatch: '登录状态校验失败，请重新发起授权。',
  oauth_token_failed: '换取知乎 access token 失败，请检查 App Key 与回调地址。',
  oauth_failed: '知乎登录失败，请稍后重试。',
};

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="card h-40 animate-pulse bg-slate-100" />
      <div className="card h-64 animate-pulse bg-slate-100" />
    </div>
  );
}

export default function UserCenter() {
  const [me, setMe] = useState<MeResponseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>('contents');
  const [notice, setNotice] = useState<'success' | string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/me', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: MeResponseData) => {
        if (!alive) return;
        setMe(data);
        const params = new URLSearchParams(window.location.search);
        if (params.get('login') === 'success') setNotice('success');
        else if (params.get('oauth') === 'error') {
          const reason = params.get('reason') || 'oauth_failed';
          setNotice(ERROR_TEXT[reason] ?? ERROR_TEXT.oauth_failed);
        }
      })
      .catch(() => {
        if (alive) setNotice('读取登录状态失败，请刷新页面重试。');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.href = '/';
  };

  if (loading) return <PageSkeleton />;

  const config = me?.config;
  const missing =
    !config ||
    !config.oauth ||
    !config.accessSecret ||
    !config.redirectUri ||
    !config.callbackIsPublic;
  const profile = me?.profile;
  const authorized = Boolean(me?.authorized);

  return (
    <div className="space-y-5">
      {notice ? (
        <div
          className={
            notice === 'success'
              ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800'
              : 'rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'
          }
        >
          {notice === 'success' ? '已成功登录知乎账号。' : notice}
        </div>
      ) : null}

      {missing && config ? <SetupNotice config={config} /> : null}

      {authorized ? (
        <>
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                {profile?.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name || '知乎头像'}
                    className="h-16 w-16 rounded-full object-cover ring-4 ring-blue-50"
                  />
                ) : (
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-blue-100 text-xl font-semibold text-zhihu">
                    {initialOf(profile?.name)}
                  </span>
                )}
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-semibold">
                    {profile?.name || '已授权知乎用户'}
                  </h1>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">
                    {profile?.headline || '已通过知乎 OAuth 登录。'}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                    {profile?.url ? (
                      <a
                        href={profile.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-zhihu hover:underline"
                      >
                        知乎主页 ↗
                      </a>
                    ) : null}
                    {me?.stateVerified === false ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                        回调未返回 state（黑客松联调模式）
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <button type="button" onClick={logout} className="btn-ghost">
                退出登录
              </button>
            </div>
          </section>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('contents')}
              className={
                tab === 'contents'
                  ? 'rounded-full bg-zhihu px-4 py-2 text-sm font-medium text-white'
                  : 'rounded-full border border-line bg-white px-4 py-2 text-sm text-muted transition hover:text-ink'
              }
            >
              我的创作
            </button>
            <button
              type="button"
              onClick={() => setTab('followees')}
              className={
                tab === 'followees'
                  ? 'rounded-full bg-zhihu px-4 py-2 text-sm font-medium text-white'
                  : 'rounded-full border border-line bg-white px-4 py-2 text-sm text-muted transition hover:text-ink'
              }
            >
              我的关注
            </button>
          </div>

          {tab === 'contents' ? <ContentPanel /> : <FolloweePanel />}
        </>
      ) : (
        <section className="card p-8 sm:p-10">
          <h1 className="text-2xl font-semibold tracking-tight">登录知乎，继续你的内容</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            登录后可查看你的知乎昵称、头像、公开创作与关注列表。授权由知乎 OAuth
            完成，本应用不会接触你的知乎密码。
          </p>
          {config?.oauth && config.redirectUri && config.callbackIsPublic ? (
            <a href="/api/auth/start" className="btn-primary mt-6">
              使用知乎账号登录
            </a>
          ) : (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              当前还没有可用的公网 HTTPS 回调地址。请先部署应用、配置
              <code className="mx-1 rounded bg-white/60 px-1">ZHIHU_REDIRECT_URI</code>
              并在知乎开放平台登记，然后重新登录。
            </div>
          )}
          {config?.effectiveRedirectUri ? (
            <div className="mt-4 rounded-xl border border-line bg-slate-50 px-4 py-3 text-xs leading-6 text-muted">
              当前回调地址：
              <code className="mx-1 break-all rounded bg-white px-1.5 py-0.5 text-ink">
                {config.effectiveRedirectUri}
              </code>
              <br />
              请把这个地址原样登记到知乎开放平台的应用回调设置里。
            </div>
          ) : null}
          <p className="mt-4 text-xs leading-5 text-muted">
            如果是在本地 localhost 预览，页面可以打开，但真实 OAuth 登录需要公网回调；
            这是知乎开放平台的限制，不是应用错误。
          </p>
        </section>
      )}
    </div>
  );
}
