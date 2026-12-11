import { useLayoutEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

import { RoutePathProvider, SITE_TITLE } from '@/shared/hooks/useDocumentTitle'

/**
 * 路由切换时先回到站点名，避免页面懒加载期间标签页还停在上一个页面。
 * 页面拿到数据后由 useDocumentTitle 覆盖成具体标题。
 *
 * 这里把 pathname 通过 context 交给页面标题 hook：路由一变，页面就会重新写一次标题。
 * 少了这一步，同一路由内的「先改标题、后改地址」会出事——对话页切会话时先换会话再改写
 * 地址，两个 commit 分开走，第二次提交里本组件把标题重置成站点名，而页面的 hook 依赖
 * 没变不会重写，标签页就永久停在站点名上（刷新反而正常，因为刷新时地址先到位、标题最后写）。
 */
export function DocumentTitle({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    document.title = SITE_TITLE
  }, [pathname])

  return <RoutePathProvider value={pathname}>{children}</RoutePathProvider>
}
