export function formatCount(value: number | undefined | null): string {
  const n = Number(value) || 0;
  if (n >= 100_000_000) return `${(n / 100_000_000).toFixed(1)} 亿`;
  if (n >= 10_000) return `${(n / 10_000).toFixed(1)} 万`;
  return String(n);
}

export function formatDate(timestamp: number | undefined | null): string {
  if (!timestamp) return '';
  const date = new Date(timestamp * 1000);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function contentTypeLabel(type: string): string {
  const map: Record<string, string> = {
    answer: '回答',
    article: '文章',
    zvideo: '视频',
    pin: '想法',
    question: '问题',
  };
  return map[type] ?? '内容';
}

export function isQuestionUrl(url: string): boolean {
  return /zhihu\.com\/question\//.test(url);
}

export function isArticleUrl(url: string): boolean {
  return /zhuanlan\.zhihu\.com\/p\//.test(url);
}

export function initialOf(name?: string | null): string {
  const value = (name || '').trim();
  return value ? value.slice(0, 1).toUpperCase() : '知';
}
