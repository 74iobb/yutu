'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { MeResponseData } from '@/lib/types';
import { initialOf } from '@/lib/format';

export default function Header() {
  const [me, setMe] = useState<MeResponseData | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: MeResponseData) => {
        if (alive) setMe(data);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const profile = me?.profile;
  const authorized = Boolean(me?.authorized);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-zhihu text-sm font-bold text-white">
              知
            </span>
            <span className="text-sm font-semibold tracking-tight">知乎热榜</span>
          </Link>
          <nav className="hidden items-center gap-4 text-sm text-muted sm:flex">
            <Link className="transition hover:text-ink" href="/">
              热榜
            </Link>
            <Link className="transition hover:text-ink" href="/user">
              我的
            </Link>
          </nav>
        </div>

        {authorized ? (
          <Link
            href="/user"
            className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-sm transition hover:bg-slate-50"
            title="进入我的知乎"
          >
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name || '知乎头像'}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-sm font-semibold text-zhihu">
                {initialOf(profile?.name)}
              </span>
            )}
            <span className="max-w-[10rem] truncate">
              {profile?.name || '已授权用户'}
            </span>
          </Link>
        ) : (
          <a href="/api/auth/start" className="btn-primary">
            知乎登录
          </a>
        )}
      </div>
    </header>
  );
}
