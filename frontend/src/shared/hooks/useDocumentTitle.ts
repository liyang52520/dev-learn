import { useEffect } from 'react'

export const SITE_TITLE = "YG's Blog"

/**
 * 标签页标题统一写成「页面 · 站点」。
 * 不传标题时回到站点名；学习线可以传「Java 面试宝典」作为自己的站点名。
 */
export function useDocumentTitle(title?: string | null, siteTitle = SITE_TITLE) {
  useEffect(() => {
    const page = title?.trim()
    document.title = page ? `${page} · ${siteTitle}` : siteTitle
  }, [title, siteTitle])
}
