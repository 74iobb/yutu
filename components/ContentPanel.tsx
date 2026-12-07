'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ContentItem, Paging } from '@/lib/types';
import { contentTypeLabel, formatCount, formatDate } from '@/lib/format';

interface ContentResponse {
  ok: boolean;
  items?: ContentItem[];
  paging?: Paging | null;
  error?: { code: string; message: string };
}

function ContentSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="card space-y-3 p-5">
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-4/5" />
        </div>
      ))}
    </div>
  );
}

export default function ContentPanel() {
  const [items, setItems] = useState<ContentItem[]>([]);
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
        `/api/user/contents?offset=${encodeURIComponent(offset)}&limit=20`,
        { cache: 'no-store' }
      );
      const data = (await response.json()) as ContentResponse;
      if (!response.ok || !data.ok) {
        setError(data.error?.message ?? '创作内容加载失败');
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

  if (loading) return <ContentSkeleton />;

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
    return <div className="card p-10 text-center text-sm text-muted">还没有公开的创作内容。</div>;
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <article key={`${item.Url}-${index}`} className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <a
              href={item.Url}
              target="_blank"
              rel="noreferrer"
              className="text-base font-semibold leading-6 text-ink transition hover:text-zhihu"
            >
              {item.Title}
            </a>
            <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-zhihu">
              {contentTypeLabel(item.ContentType)}
            </span>
          </div>
          {item.Summary ? (
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{item.Summary}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span>{formatDate(item.CreatedAt)}</span>
            <span>赞 {formatCount(item.LikeCount)}</span>
            <span>评论 {formatCount(item.CommentCount)}</span>
            <span>收藏 {formatCount(item.FavoriteCount)}</span>
            <a
              href={item.Url}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-zhihu"
            >
              查看原文 ↗
            </a>
          </div>
        </article>
      ))}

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
