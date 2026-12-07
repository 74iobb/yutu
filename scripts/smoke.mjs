/**
 * 知乎开放平台连通性自检。不会打印 Access Secret 或用户内容正文。
 *
 * 用法：
 *   pnpm smoke
 *   # 或
 *   node --env-file=.env.local scripts/smoke.mjs
 */
const secret = process.env.ZHIHU_ACCESS_SECRET?.trim() || '';
if (!secret) {
  console.error('缺少 ZHIHU_ACCESS_SECRET。');
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${secret}`,
  'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
  'Content-Type': 'application/json',
};

async function check(name, url) {
  try {
    const response = await fetch(url, { headers, cache: 'no-store' });
    const payload = await response.json().catch(() => ({}));
    const code = payload.Code ?? payload.code;
    const message = payload.Message ?? payload.message ?? '';
    const data = payload.Data ?? payload.data ?? {};
    const items = Array.isArray(data.Items) ? data.Items : [];
    const paging = data.Paging ?? null;
    const ok = response.ok && (code === 0 || code === 20000);
    console.log(
      `${ok ? '✓' : '✗'} ${name}  HTTP ${response.status}  Code=${code}  Items=${items.length}` +
        (paging ? `  IsEnd=${paging.IsEnd}  NextOffset=${paging.NextOffset ?? ''}` : '')
    );
    if (!ok) {
      console.log(`  Message: ${message || '(empty)'}`);
      return false;
    }
    return true;
  } catch (error) {
    console.log(`✗ ${name}  网络错误：${error instanceof Error ? error.message : 'unknown'}`);
    return false;
  }
}

const results = [];
results.push(
  await check(
    '热榜 hot_list',
    'https://developer.zhihu.com/api/v1/content/hot_list?Limit=5'
  )
);
results.push(
  await check(
    '我的创作 user/contents',
    'https://developer.zhihu.com/api/v1/user/contents?ContentType=all&Offset=0&Limit=3'
  )
);
results.push(
  await check(
    '我的关注 user/followees',
    'https://developer.zhihu.com/api/v1/user/followees?Offset=0&Limit=3'
  )
);

const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} 项通过。`);
console.log('OAuth 登录还需要：公网 HTTPS 回调 + ZHIHU_REDIRECT_URI + 知乎开放平台登记。');
process.exit(passed === results.length ? 0 : 1);
