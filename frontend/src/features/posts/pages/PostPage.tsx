import { useParams } from 'react-router-dom'

import { ArticleView } from '../components/ArticleView'
import { ReadingProgress } from '../components/ReadingProgress'
import { usePost } from '../hooks'
import { ArticleSkeleton } from '@/shared/components/PageSkeleton'
import { NotFoundPage } from '@/app/NotFoundPage'
import { ApiError } from '@/shared/api/client'
import { useDocumentTitle } from '@/shared/hooks'

export default function PostPage() {
  const { slug = '' } = useParams()
  const { data, error, isPending } = usePost(slug)
  const notFound = error instanceof ApiError && error.status === 404
  useDocumentTitle(notFound ? '页面不存在' : (data?.meta.title ?? '文章'))

  if (notFound) return <NotFoundPage />
  if (isPending) return <ArticleSkeleton />
  if (!data) {
    return (
      <div className="page-shell">
        <p className="muted">文章加载失败。</p>
      </div>
    )
  }
  return (
    <div className="page-shell article-page">
      <ReadingProgress />
      <ArticleView post={data} />
    </div>
  )
}
