import type { Metadata } from 'next';
import Header from '@/components/Header';
import './globals.css';

export const metadata: Metadata = {
  title: '知乎热榜 · Next.js',
  description: '知乎热榜与账号中心：Next.js 全栈 Demo，接入知乎开放平台与 OAuth。',
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">
        <Header />
        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6">
          {children}
        </main>
        <footer className="border-t border-line bg-white/60">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-muted sm:px-6">
            <span>知乎热榜 · Next.js 全栈 Demo</span>
            <span>
              数据来自知乎开放平台，内容版权归原作者所有；本 Demo 不存储热榜内容。
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
