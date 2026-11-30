import { lazy, Suspense } from 'react'
import { Outlet } from 'react-router-dom'

import { PageSkeleton } from '@/shared/components/PageSkeleton'
import { Footer } from './Footer'
import { Header } from './Header'

const ChatOverlay = lazy(() =>
  import('@/features/chat/ChatOverlay').then((module) => ({ default: module.ChatOverlay })),
)

export function SiteLayout() {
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
      {/* 划词与追问入口始终可用；右下角按钮是否常驻由 ChatOverlay 内的后台开关决定 */}
      <Suspense fallback={null}>
        <ChatOverlay />
      </Suspense>
    </div>
  )
}
