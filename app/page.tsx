import Link from 'next/link';
import HotBoard from '@/components/HotBoard';

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 px-6 py-10 text-white sm:px-10">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-blue-100">
            Zhihu Open Platform
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            知乎热榜
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-50">
            实时抓取知乎开放平台热榜，展示标题、摘要与原文链接。登录知乎账号后，可查看你的创作与关注列表。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/user" className="btn bg-white text-blue-700 hover:bg-blue-50">
              进入我的账号
            </Link>
            <a
              href="https://developer.zhihu.com/"
              target="_blank"
              rel="noreferrer"
              className="btn border border-white/40 text-white hover:bg-white/10"
            >
              知乎开放平台 ↗
            </a>
          </div>
        </div>
      </section>

      <HotBoard />
    </div>
  );
}
