'use client';

import type { PublicConfigStatus } from '@/lib/types';

function Status({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={
        ok
          ? 'rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700'
          : 'rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700'
      }
    >
      {label}：{ok ? '已配置' : '未配置'}
    </span>
  );
}

export default function SetupNotice({ config }: { config: PublicConfigStatus }) {
  const callbackOk = config.redirectUri && config.callbackIsPublic;
  return (
    <div className="card border-amber-200 bg-amber-50/70 p-5">
      <h3 className="text-sm font-semibold text-amber-900">配置提示</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        <Status ok={config.oauth} label="OAuth App Key" />
        <Status ok={config.accessSecret} label="开放平台 Access Secret" />
        <Status ok={Boolean(config.redirectUri)} label="回调地址" />
        <Status ok={Boolean(callbackOk)} label="公网 HTTPS 回调" />
      </div>
      <div className="mt-4 space-y-2 text-sm leading-6 text-amber-900/90">
        <p>
          <strong>OAuth App ID</strong>：{config.appId}。
        </p>
        <p>
          <strong>Access Secret</strong> 与 OAuth App Key 不是同一个东西；热榜、创作、关注接口都需要它。
          在{' '}
          <a
            className="underline"
            href="https://developer.zhihu.com/profile"
            target="_blank"
            rel="noreferrer"
          >
            developer.zhihu.com/profile
          </a>{' '}
          申请。
        </p>
        <p>
          <strong>真实登录</strong>需要公网 HTTPS 回调，并在知乎开放平台登记同一个地址；本地
          localhost 只能预览页面，不能完成授权。
        </p>
        <p>
          <strong>本应用当前回调</strong>：
          <code className="mx-1 rounded bg-white/70 px-1.5 py-0.5 text-xs">
            {config.effectiveRedirectUri || '尚未生成（需要先知道部署域名）'}
          </code>
          <br />
          把这个地址原样登记到知乎开放平台即可；无需再手写 ZHIHU_REDIRECT_URI。
        </p>
      </div>
      <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-6 text-slate-100">
{`ZHIHU_APP_ID=1719
ZHIHU_APP_KEY=<OAuth App Key>
ZHIHU_ACCESS_SECRET=<开放平台 Access Secret>
ZHIHU_REDIRECT_URI=https://your-domain.com/auth/callback
SESSION_SECRET=<32+ 位随机字符串>`}
      </pre>
    </div>
  );
}
