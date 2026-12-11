import { lazy, Suspense } from 'react'
import { Outlet } from 'react-router-dom'

import { useAuth } from '@/features/admin/auth/useAuth'
import { PageSkeleton } from '@/shared/components/PageSkeleton'
import { Footer } from './Footer'
import { Header } from './Header'

const ChatOverlay = lazy(() =>
  import('@/features/chat/ChatOverlay').then((module) => ({ default: module.ChatOverlay })),
)

export function SiteLayout() {
  // 匿名读者没有对话权限：不挂划词入口，避免任何私有接口被触发。
  const { authenticated } = useAuth()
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
      {/* 划词与追问入口始终可用，命中后打开页面内悬浮窗 */}
      {authenticated && (
        <Suspense fallback={null}>
          <ChatOverlay />
        </Suspense>
      )}
    </div>
  )
}
