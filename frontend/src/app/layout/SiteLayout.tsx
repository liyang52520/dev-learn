import { lazy, Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'

import { fetchMe } from '@/features/admin/api'
import { PageSkeleton } from '@/shared/components/PageSkeleton'
import { Footer } from './Footer'
import { Header } from './Header'

const ChatOverlay = lazy(() =>
  import('@/features/chat/ChatOverlay').then((module) => ({ default: module.ChatOverlay })),
)

export function SiteLayout() {
  // 复用 AdminGuard 的缓存，决定是否挂载 ChatOverlay（悬浮窗 + launcher 按钮）
  const { data: authState } = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: fetchMe,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })

  return (
    <div className="site">
      <Header />
      <main className="site-main">
        {/* 路由级 Suspense 放在布局内部：切换页面时顶栏和页脚不会被骨架替换掉 */}
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {/* 后台开关只控制页面内悬浮按钮；顶部导航的 AI 入口始终保留 */}
      {authState?.aiButtonVisible === true && (
        <Suspense fallback={null}>
          <ChatOverlay />
        </Suspense>
      )}
    </div>
  )
}
