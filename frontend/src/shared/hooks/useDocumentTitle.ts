import { useEffect } from 'react'

export const SITE_TITLE = "YG's Blog"

/**
 * 标签页标题统一写成「页面 · 站点」。
 * 不传标题时回到站点名，用于首页、加载失败这类没有具体页面的情况。
 */
export function useDocumentTitle(title?: string | null) {
  useEffect(() => {
    const page = title?.trim()
    document.title = page ? `${page} · ${SITE_TITLE}` : SITE_TITLE
  }, [title])
}
