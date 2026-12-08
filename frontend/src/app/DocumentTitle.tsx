import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { SITE_TITLE } from '@/shared/hooks/useDocumentTitle'

/**
 * 路由切换时先回到站点名，避免页面懒加载期间标签页还停在上一个页面。
 * 页面拿到数据后由 useDocumentTitle 覆盖成具体标题。
 */
export function DocumentTitle() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    document.title = SITE_TITLE
  }, [pathname])

  return null
}
