import { createContext, useEffect, useContext } from 'react'

export const SITE_TITLE = "YG's Blog"

/**
 * 当前路由路径，由 `DocumentTitle` 提供。
 *
 * 路由换了以后 `DocumentTitle` 会先把标题退回站点名，页面得在那之后再写一次；
 * 页面标题 hook 把这个值算进依赖里，路由一变就重新认领标签页。
 * 默认空串：不在路由里的调用方（单元测试、独立入口）照常工作。
 */
const RoutePathContext = createContext('')

export const RoutePathProvider = RoutePathContext.Provider

/**
 * 标签页标题统一写成「页面 · 站点」。
 * 不传标题时回到站点名，用于首页、加载失败这类没有具体页面的情况。
 */
export function useDocumentTitle(title?: string | null) {
  const routePath = useContext(RoutePathContext)

  useEffect(() => {
    const page = title?.trim()
    document.title = page ? `${page} · ${SITE_TITLE}` : SITE_TITLE
  }, [title, routePath])
}
