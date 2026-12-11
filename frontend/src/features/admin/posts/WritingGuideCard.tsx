import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { fetchBlogGuide } from '../api'
import { formatBytes, guideExcerpt, guideSections } from './guideText'
import { WritingGuideModal } from './WritingGuideModal'

/**
 * 文章管理页的写作规范入口：缩略展示 blog/AGENTS.md，点击打开预览/编辑弹窗。
 *
 * 数据与弹窗状态都收在这一个组件里，列表页只负责摆放，避免页面文件越过 150 行上限。
 */
export function WritingGuideCard() {
  const [open, setOpen] = useState(false)
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['admin', 'blog-guide'],
    queryFn: fetchBlogGuide,
    retry: false,
  })
  const summary = useMemo(
    () =>
      data
        ? { excerpt: guideExcerpt(data.content), sections: guideSections(data.content) }
        : null,
    [data],
  )
  const ready = Boolean(data && summary)

  const openGuide = () => {
    if (isPending) return
    if (isError) {
      void refetch()
      return
    }
    if (ready) setOpen(true)
  }

  return (
    <>
      <button
        type="button"
        className={`admin-guide${isError ? ' is-error' : ''}${ready ? '' : ' is-muted'}`}
        onClick={openGuide}
        disabled={isPending}
        aria-label="预览并编辑文章编写规范 AGENTS.md"
      >
        <span className="admin-guide-main">
          <span className="admin-guide-kicker">
            WRITING GUIDE
            <code>blog/AGENTS.md</code>
          </span>
          <span className="admin-guide-title">文章编写规范</span>
          <span className="admin-guide-desc">
            {isError
              ? '读取失败，点一下重试。'
              : ready
                ? '写作原则、Front Matter、排版与交付约定的唯一来源；保存后立即对下次写稿生效。'
                : '正在读取 blog/AGENTS.md…'}
          </span>
          <span className="admin-guide-meta">
            {ready && summary ? (
              <>
                <span>{summary.sections} 节</span>
                <span>{formatBytes(data?.size ?? 0)}</span>
                <span>更新于 {data?.updatedDisplay}</span>
              </>
            ) : (
              <span>Markdown · 由 dev-anki 数据仓同步</span>
            )}
          </span>
        </span>
        <span className="admin-guide-preview">
          <span className="admin-guide-excerpt">
            {summary?.excerpt || 'AGENTS.md 的缩略预览会显示在这里。'}
          </span>
          <span className="admin-guide-cta">
            {isError ? '重新读取' : '预览并编辑'}
            <span className="admin-guide-arrow" aria-hidden="true">
              →
            </span>
          </span>
        </span>
      </button>

      {open && data && <WritingGuideModal guide={data} onClose={() => setOpen(false)} />}
    </>
  )
}
