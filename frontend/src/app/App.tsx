import { lazy, Suspense } from 'react'
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'

import { DocumentTitle } from './DocumentTitle'
import { Providers } from './providers'
import { ScrollToTop } from './ScrollToTop'
import { SiteLayout } from './layout/SiteLayout'
import { AdminGuard } from '@/features/admin/auth/AdminGuard'
import { AdminLayout } from '@/features/admin/AdminLayout'
import { PageSkeleton } from '@/shared/components/PageSkeleton'
import { NotFoundPage } from './NotFoundPage'

const HomePage = lazy(() => import('@/features/posts/pages/HomePage'))
const PostPage = lazy(() => import('@/features/posts/pages/PostPage'))
const ArchivePage = lazy(() => import('@/features/blog/pages/ArchivePage'))
const TagsPage = lazy(() => import('@/features/blog/pages/TagsPage'))
const TagPage = lazy(() => import('@/features/blog/pages/TagPage'))
const CategoriesPage = lazy(() => import('@/features/blog/pages/CategoriesPage'))
const CategoryPage = lazy(() => import('@/features/blog/pages/CategoryPage'))
const StudyIndexPage = lazy(() => import('@/features/study/pages/StudyIndexPage'))
const TopicPage = lazy(() => import('@/features/study/pages/TopicPage'))
const QuestionPage = lazy(() => import('@/features/study/pages/QuestionPage'))
const ReviewPage = lazy(() => import('@/features/review/pages/ReviewPage'))
const ChatPage = lazy(() => import('@/features/chat/ChatPage'))
const ChatLayout = lazy(() =>
  import('@/features/chat/ChatLayout').then((module) => ({ default: module.ChatLayout })),
)
const AdminLoginPage = lazy(() => import('@/features/admin/auth/AdminLoginPage'))
const AdminListPage = lazy(() => import('@/features/admin/posts/AdminListPage'))
const AdminEditorPage = lazy(() => import('@/features/admin/posts/AdminEditorPage'))
const AdminPreviewPage = lazy(() => import('@/features/admin/posts/AdminPreviewPage'))
const AdminStudyPage = lazy(() => import('@/features/admin/study/AdminStudyPage'))
const AdminChatPage = lazy(() => import('@/features/admin/AdminChatPage'))
const AdminBackupPage = lazy(() => import('@/features/admin/backup/AdminBackupPage'))

const basename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'

export function App() {
  return (
    <Providers>
      <BrowserRouter basename={basename}>
        <DocumentTitle>
          <ScrollToTop />
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              {/* 博客是公开面：匿名读者可以直接浏览文章、归档、标签与分类 */}
              <Route element={<SiteLayout />}>
                <Route index element={<HomePage />} />
                <Route path="posts/:slug" element={<PostPage />} />
                <Route path="blog/archive" element={<ArchivePage />} />
                <Route path="blog/tags" element={<TagsPage />} />
                <Route path="blog/tags/:tag" element={<TagPage />} />
                <Route path="blog/categories" element={<CategoriesPage />} />
                <Route path="blog/categories/:category" element={<CategoryPage />} />
                {/* 学习区仍需登录：未登录会被守卫送回登录页 */}
                <Route
                  element={
                    <AdminGuard>
                      <Outlet />
                    </AdminGuard>
                  }
                >
                  <Route path="study" element={<StudyIndexPage />} />
                  <Route path="study/:topic" element={<TopicPage />} />
                  <Route path="study/:topic/:qid" element={<QuestionPage />} />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
              <Route
                path="chat"
                element={
                  <AdminGuard>
                    <ChatLayout />
                  </AdminGuard>
                }
              >
                <Route index element={<ChatPage />} />
                <Route path=":sessionId" element={<ChatPage />} />
              </Route>
              <Route
                path="review"
                element={
                  <AdminGuard>
                    <ReviewPage />
                  </AdminGuard>
                }
              />
              <Route path="admin/login" element={<AdminLoginPage />} />
              {/* 后台统一走布局路由：登录守卫与顶栏只在这里出现一次 */}
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<AdminListPage />} />
                <Route path="study" element={<AdminStudyPage />} />
                <Route path="chat" element={<AdminChatPage />} />
                <Route path="backup" element={<AdminBackupPage />} />
                <Route path="edit/:type/:slug" element={<AdminEditorPage />} />
                <Route path="preview/:type/:slug" element={<AdminPreviewPage />} />
              </Route>
            </Routes>
          </Suspense>
        </DocumentTitle>
      </BrowserRouter>
    </Providers>
  )
}
