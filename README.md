# 知乎热榜 · Next.js 全栈 Demo

> 一个**独立**的 Next.js App Router 全栈项目：
> - 服务端调用知乎开放平台热榜接口并渲染；
> - 接入知乎 OAuth，右上角展示登录用户，点击头像进入 `/user`；
> - 用户页展示昵称、头像、公开创作、关注列表，支持分页 / 点击加载更多。

> ⚠️ **和当前仓库的关系**：当前平台项目是 **react-vite**（域途），本目录 `zhihu-next/` 是独立子项目，**不影响**现有应用的构建与发布。它需要单独 `pnpm install / build / start`，可部署到 Vercel、Sealos、Docker 等支持 Node 的环境。
>
> **当前状态（2026-12-07）**：已用 Access Secret 实测热榜、我的创作、我的关注 3 个接口全部 HTTP 200（`pnpm smoke` 3/3 通过）。OAuth 登录等待公网 HTTPS 回调部署。

---

## 1. 功能

| 模块 | 说明 |
|---|---|
| 首页热榜 | `GET /api/hot` 代理知乎热榜；标题、摘要、缩略图、原文链接；60 秒服务端缓存 |
| 登录 | `GET /api/auth/start` → 知乎授权页 → `/auth/callback` → 加密 HttpOnly 会话 |
| 右上角 | 已登录显示头像 + 昵称；点击进入 `/user` |
| 用户页 | `/user`：资料卡、我的创作、我的关注 |
| 分页 | 创作 / 关注均使用 `Offset + Limit`，`Paging.NextOffset` 原样回传；「加载更多」 |
| 错误态 | 未配置 Secret、鉴权失败、额度用尽、无数据、网络异常都有明确提示 |
| 安全 | `app_key` / `access_secret` 只在服务端；OAuth token 加密后放 HttpOnly cookie |

## 2. 技术栈

- Next.js 14（App Router）+ React 18 + TypeScript
- Tailwind CSS 3
- Node.js 22+
- 无数据库；OAuth token 存在加密 cookie（AES-256-GCM）；热榜只在内存缓存 60 秒

## 3. 目录

```text
zhihu-next/
├─ app/
│  ├─ page.tsx                 首页（热榜）
│  ├─ user/page.tsx            用户中心
│  ├─ auth/callback/route.ts   OAuth 回调
│  └─ api/
│     ├─ hot/route.ts          热榜代理
│     ├─ me/route.ts           当前登录态
│     ├─ health/route.ts       部署健康检查
│     ├─ auth/start/route.ts   发起授权
│     ├─ auth/logout/route.ts  退出登录
│     └─ user/
│        ├─ contents/route.ts  我的创作（分页）
│        └─ followees/route.ts 我的关注（分页）
├─ components/                 Header / HotBoard / UserCenter / 列表 / 配置提示
├─ lib/
│  ├─ config.ts                服务端配置
│  ├─ zhihu.ts                 知乎 API 封装
│  ├─ session.ts               AES-GCM 会话 cookie
│  ├─ api.ts                   统一错误
│  ├─ format.ts                展示格式化
│  └─ types.ts                 类型
├─ .env.example
└─ Dockerfile
```

## 4. 快速开始

```bash
cd zhihu-next
pnpm install
cp .env.example .env.local   # 已有 .env.local 则直接编辑
pnpm dev
```

打开 <http://localhost:3000>。**本地只能预览页面，真实 OAuth 登录需要公网 HTTPS 回调**。

连通性自检（不会打印密钥或正文，只打印状态与数量）：

```bash
pnpm smoke
```

## 5. 环境变量

| 变量 | 必填 | 说明 |
|---|---:|---|
| `ZHIHU_APP_ID` | 是 | OAuth 应用 ID，本项目为 `1719` |
| `ZHIHU_APP_KEY` | 是 | OAuth 应用密钥；**只在服务端使用**，不要加 `NEXT_PUBLIC_` |
| `ZHIHU_ACCESS_SECRET` | 是 | 开放平台 Access Secret；热榜、创作、关注接口的 Bearer 凭证 |
| `ZHIHU_REDIRECT_URI` | 可选 | 公网 HTTPS 回调。**不填时自动使用当前请求域名的 `/auth/callback`**；填了就必须与知乎开放平台登记值完全一致 |
| `SESSION_SECRET` | 建议 | 会话加密密钥，32+ 位随机字符串；未设置时回退到 App Key（不推荐） |
| `ALLOW_LOCAL_OAUTH` | 否 | 设为 `1` 时允许 localhost 发起授权（真实登录仍可能失败，仅联调用） |

> **重要**：`ZHIHU_APP_KEY` 与 `ZHIHU_ACCESS_SECRET` 不是同一个东西。
> - App Key：OAuth 换 token 用；
> - Access Secret：调用开放平台数据接口用，在 <https://developer.zhihu.com/profile> 申请。
>
> 用户提供的 App Key 已写入本地 `.env.local`（已 gitignore，不会进前端包）。生产环境请改用平台 Secret / 环境变量；不要把密钥提交到公开仓库。

## 6. OAuth 流程

```text
浏览器
  → GET /api/auth/start
  → 302 https://openapi.zhihu.com/authorize
        ?redirect_uri=...&app_id=1719&response_type=code&state=...
  → 用户登录并确认
  → 302 https://<你的域名>/auth/callback?authorization_code=...
  → 服务端 POST https://openapi.zhihu.com/access_token
        app_id / app_key / grant_type=authorization_code / redirect_uri / code
  → 拿到 access_token（expires_in）
  → GET https://openapi.zhihu.com/user（Authorization + X-OAuth-Token）
  → 写入加密 HttpOnly cookie → 302 /user
```

调用用户数据 API 时同时带：

```http
Authorization: Bearer <ZHIHU_ACCESS_SECRET>
X-OAuth-Token: <用户 OAuth access_token>
X-Request-Timestamp: <秒级时间戳>
```

### 已知协议边界

- 知乎回调实测参数是 `authorization_code`（同时兼容 `code`）；
- token 接口表单字段仍叫 `code`；
- 回调可能不返回 `state`；本项目在返回时校验，缺失时标记「黑客松联调模式」；
- 没有 refresh token / 撤销 / 解绑；token 过期需重新授权；
- `/user` 没有正式响应 schema，资料读取失败时页面用「已授权用户」兜底，不伪造字段。

## 7. API 一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/hot?limit=30` | 热榜；服务端 60 秒缓存 |
| GET | `/api/me` | 登录态、资料、配置状态 |
| GET | `/api/auth/start` | 发起 OAuth |
| GET | `/auth/callback` | OAuth 回调 |
| POST | `/api/auth/logout` | 清除会话 |
| GET | `/api/user/contents?offset=0&limit=20` | 我的创作 |
| GET | `/api/user/followees?offset=0&limit=20` | 我的关注 |
| GET | `/api/health` | 健康检查 + 配置是否就绪 |

知乎上游：

| 能力 | 上游 |
|---|---|
| 热榜 | `https://developer.zhihu.com/api/v1/content/hot_list` |
| 创作 | `https://developer.zhihu.com/api/v1/user/contents` |
| 关注 | `https://developer.zhihu.com/api/v1/user/followees` |
| 用户资料 | `https://openapi.zhihu.com/user` |
| 授权 | `https://openapi.zhihu.com/authorize` |
| Token | `https://openapi.zhihu.com/access_token` |

## 8. 部署

### Vercel（推荐）

1. 把 `zhihu-next/` 作为独立项目导入 Vercel（Root Directory 选 `zhihu-next`）；
2. 在 Project Settings → Environment Variables 配置第 5 节变量；
3. 部署完成后，打开 `/user` 的「配置提示」，复制「本应用当前回调」（形如 `https://<vercel-domain>/auth/callback`）；
4. 在知乎开放平台登记同一个回调；
5. 打开 `/api/health` 确认 `oauth/accessSecret/redirectUri` 均为 `true`，然后点「知乎登录」。

### Docker / Sealos

```bash
cd zhihu-next
docker build -t zhihu-next .
docker run -p 3000:3000 --env-file .env.production zhihu-next
```

`.env.production` 至少需要第 5 节的 5 个变量；`ZHIHU_REDIRECT_URI` 用公网 HTTPS。

## 9. 额度与缓存

- 知乎热榜邀测额度：**100 次/日**（与同账号其他 Secret 共享额度池）；
- 本项目对热榜做 60 秒内存缓存，正常浏览不会每次刷新都打上游；
- 用户创作 / 关注额度以知乎开放平台个人中心为准；
- 触发限流时页面会提示「额度可能已用完」。

## 10. 常见问题

| 现象 | 处理 |
|---|---|
| 热榜 503 `MISSING_ACCESS_SECRET` | 配置 `ZHIHU_ACCESS_SECRET`（不是 App Key） |
| 热榜 401 / 20001 | Access Secret 无效或已删除 |
| 热榜 429 / 30001 | 当日额度用尽 |
| 登录跳回 `deployment_required` | 当前是 localhost；先部署公网 HTTPS |
| 登录跳回 `redirect_uri_invalid` | 回调不是公网 HTTPS，或与登记值不一致 |
| 登录后资料为空 | `/user` 无正式 schema；用「已授权用户」兜底，不影响创作/关注接口 |
| 部署后配置仍显示未配置 | 环境变量没有注入到运行环境；检查 Vercel/Sealos Secret 后重新部署 |
| 知乎表单里的「跳转地址」 | 那是开发文档/快速开始链接，**不要填成回调**；回调请填 `https://<你的域名>/auth/callback` |

## 11. 安全说明

- `app_key`、`access_secret` 只在 `lib/config.ts` / route handler 读取，不会进入客户端 bundle；
- OAuth token 使用 AES-256-GCM 加密后写入 HttpOnly、SameSite=Lax、生产环境 Secure 的 cookie；
- 不记录 authorization code、app_key、access_secret、OAuth token；
- `.env.local` 已在 `.gitignore` 中；生产环境用平台 Secret；
- 这是黑客松联调基线，不是经过安全评审的生产登录方案。

## 12. 参考

- 知乎黑客松 Skill：<https://zhstatic.zhihu.com/skill/zhihu-hackathon-skill_v2026s2.zip>
- 知乎开放平台个人中心：<https://developer.zhihu.com/profile>
- OAuth 文档（Skill 内 `references/oauth.md`）
- 用户数据 API（Skill 内 `references/user-api.md`）
- 热榜接口（Skill 内 `references/http-api.md`）
