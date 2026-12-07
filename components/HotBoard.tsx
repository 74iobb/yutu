'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { HotItem } from '@/lib/types';
import { isArticleUrl, isQuestionUrl } from '@/lib/format';

type Filter = 'all' | 'question' | 'article';

interface HotResponse {
  ok: boolean;
  total?: number;
  items?: HotItem[];
  cachedAt?: string;
  cached?: boolean;
  error?: { code: string; message: string };
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'question', label: '问题' },
  { key: 'article', label: '文章' },
];

function HotSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="card flex gap-4 p-4">
          <div className="skeleton h-6 w-6 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-2/3" />
          </div>
          <div className="skeleton hidden h-20 w-28 shrink-0 sm:block" />
        </div>
      ))}
    </div>
  );
}

export default function HotBoard() {
  const [items, setItems] = useState<HotItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [cached, setCached] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/hot?limit=30', { cache: 'no-store' });
      const data = (await response.json()) as HotResponse;
      if (!response.ok || !data.ok) {
        setError(
          data.error ?? {
            code: 'REQUEST_FAILED',
            message: '热榜加载失败，请稍后重试。',
          }
        );
        setItems([]);
        return;
      }
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setUpdatedAt(data.cachedAt ? new Date(data.cachedAt) : new Date());
      setCached(Boolean(data.cached));
    } catch {
      setError({ code: 'NETWORK_ERROR', message: '网络异常，请稍后重试。' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    if (filter === 'question') return items.filter((item) => isQuestionUrl(item.Url));
    if (filter === 'article') return items.filter((item) => isArticleUrl(item.Url));
    return items;
  }, [items, filter]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">实时热榜</h2>
          <p className="mt-1 text-xs text-muted">
            共 {total} 条 · 缓存 60 秒 · 邀测额度 100 次/日
            {updatedAt ? ` · 更新于 ${updatedAt.toLocaleTimeString('zh-CN', { hour12: false })}` : ''}
            {cached ? ' · 来自缓存' : ''}
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="btn-ghost" disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={
              filter === item.key
                ? 'rounded-full bg-zhihu px-3 py-1 text-xs font-medium text-white'
                : 'chip transition hover:text-ink'
            }
          >
            {item.label}
            {item.key !== 'all'
              ? ` ${items.filter((hot) => (item.key === 'question' ? isQuestionUrl(hot.Url) : isArticleUrl(hot.Url))).length}`
              : ` ${items.length}`}
          </button>
        ))}
      </div>

      {loading ? <HotSkeleton /> : null}

      {!loading && error ? (
        <div className="card p-6">
          <div className="text-sm font-medium text-red-600">{error.message}</div>
          {error.code === 'MISSING_ACCESS_SECRET' ? (
            <div className="mt-2 space-y-2 text-sm text-muted">
              <p>
                热榜与用户数据接口需要知乎开放平台的 Access Secret（与 OAuth App Key 不是同一个东西）。
              </p>
              <p>
                前往{' '}
                <a
                  className="text-zhihu underline"
                  href="https://developer.zhihu.com/profile"
                  target="_blank"
                  rel="noreferrer"
                >
                  developer.zhihu.com/profile
                </a>{' '}
                申请后，在项目环境变量中配置 <code>ZHIHU_ACCESS_SECRET</code>。
              </p>
            </div>
          ) : null}
          <button type="button" onClick={() => void load()} className="btn-primary mt-4">
            重试
          </button>
        </div>
      ) : null}

      {!loading && !error && filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">
          没有匹配的热榜条目。
        </div>
      ) : null}

      {!loading && !error ? (
        <ol className="space-y-3">
          {filtered.map((item, index) => {
            const rank = items.indexOf(item) + 1;
            return (
              <li key={`${item.Url}-${index}`} className="card group p-4 transition hover:border-blue-200">
                <div className="flex gap-4">
                  <div className="flex w-8 shrink-0 flex-col items-center">
                    <span
                      className={
                        rank <= 3
                          ? 'grid h-7 w-7 place-items-center rounded-full bg-zhihu text-xs font-bold text-white'
                          : 'grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-muted'
                      }
                    >
                      {rank}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <a
                      href={item.Url}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-base font-semibold leading-6 text-ink transition group-hover:text-zhihu"
                    >
                      {item.Title}
                    </a>
                    {item.Summary ? (
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">
                        {item.Summary}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-zhihu">
                        {isArticleUrl(item.Url) ? '文章' : '问题'}
                      </span>
                      <a
                        href={item.Url}
                        target="_blank"
                        rel="noreferrer"
                        className="transition hover:text-zhihu"
                      >
                        打开知乎原文 ↗
                      </a>
                    </div>
                  </div>
                  {item.ThumbnailUrl ? (
                    <a
                      href={item.Url}
                      target="_blank"
                      rel="noreferrer"
                      className="hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:block"
                    >
                      <img
                        src={item.ThumbnailUrl}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
    </section>
  );
}
