'use client';

import { useCallback, useEffect, useState } from 'react';
import type { FolloweeItem, Paging } from '@/lib/types';
import { formatCount, initialOf } from '@/lib/format';

interface FolloweeResponse {
  ok: boolean;
  items?: FolloweeItem[];
  paging?: Paging | null;
  error?: { code: string; message: string };
}

function FolloweeSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="card flex items-center gap-3 p-4">
          <div className="skeleton h-11 w-11 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-1/2" />
            <div className="skeleton h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FolloweePanel() {
  const [items, setItems] = useState<FolloweeItem[]>([]);
  const [paging, setPaging] = useState<Paging | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (offset: string, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/user/followees?offset=${encodeURIComponent(offset)}&limit=20`,
        { cache: 'no-store' }
      );
      const data = (await response.json()) as FolloweeResponse;
      if (!response.ok || !data.ok) {
        setError(data.error?.message ?? '关注列表加载失败');
        return;
      }
      setItems((current) => (append ? [...current, ...(data.items ?? [])] : data.items ?? []));
      setPaging(data.paging ?? null);
    } catch {
      setError('网络异常，请稍后重试');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void load('0', false);
  }, [load]);

  const canLoadMore = Boolean(paging && paging.IsEnd !== true && paging.NextOffset != null);

  const loadMore = () => {
    if (loadingMore || !canLoadMore) return;
    const offset = String(paging?.NextOffset ?? items.length);
    void load(offset, true);
  };

  if (loading) return <FolloweeSkeleton />;

  if (error && items.length === 0) {
    return (
      <div className="card p-6 text-sm text-red-600">
        {error}
        <button type="button" onClick={() => void load('0', false)} className="btn-ghost ml-3">
          重试
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return <div className="card p-10 text-center text-sm text-muted">还没有公开的关注用户。</div>;
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <a
            key={item.UrlToken || item.Url}
            href={item.Url}
            target="_blank"
            rel="noreferrer"
            className="card flex items-center gap-3 p-4 transition hover:border-blue-200"
          >
            {item.AvatarUrl ? (
              <img
                src={item.AvatarUrl}
                alt={item.Fullname}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-11 w-11 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-semibold text-zhihu">
                {initialOf(item.Fullname)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">{item.Fullname}</div>
              <div className="line-clamp-1 text-xs text-muted">
                {item.Headline || '这个人很神秘，什么都没有写'}
              </div>
              <div className="mt-1 text-xs text-muted">
                粉丝 {formatCount(item.FollowerCount)}
              </div>
            </div>
          </a>
        ))}
      </div>

      {error ? <div className="text-center text-sm text-red-600">{error}</div> : null}

      <div className="flex justify-center pt-2">
        {canLoadMore ? (
          <button type="button" onClick={loadMore} className="btn-ghost" disabled={loadingMore}>
            {loadingMore ? '加载中…' : '加载更多'}
          </button>
        ) : (
          <span className="text-xs text-muted">已经到底了</span>
        )}
      </div>
    </div>
  );
}
