import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { AccountMenu } from '@/features/admin/auth/AccountMenu'
import { useAuth } from '@/features/admin/auth/useAuth'
import { BrandMark } from '@/shared/components/BrandMark'
import { MoonIcon, SearchIcon, SunIcon } from '@/shared/components/Icons'
import { useHeaderVisibility, useTheme } from '@/shared/hooks'

const SearchDialog = lazy(() => import('@/features/search/components/SearchDialog'))

const SITE = {
  name: "YG's Blog",
  email: '378776683@qq.com',
  github: 'https://github.com/liyang52520',
}

export function Header() {
  const { pathname } = useLocation()
  const { theme, toggle } = useTheme()
  // 博客对匿名读者开放；学习、AI、搜索与后台只在登录后出现。
  const { authenticated } = useAuth()
  const [searchOpen, setSearchOpen] = useState(false)
  const { hidden, snapping } = useHeaderVisibility(pathname)

  useEffect(() => {
    if (!authenticated) setSearchOpen(false)
  }, [authenticated])

  useEffect(() => {
    if (!authenticated) return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      if (event.key === 'Escape') setSearchOpen(false)
      if (typing) return
      // 聊天页把 ⌘K / Ctrl+K 留给会话搜索
      if (
        window.location.pathname.startsWith('/chat') &&
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        return
      }
      if (event.key === '/' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [authenticated])

  const isBlog = pathname === '/' || pathname.startsWith('/posts') || pathname.startsWith('/blog')
  const isStudy = pathname.startsWith('/study')
  const isChat = pathname.startsWith('/chat')
  const dark = theme === 'dark'
  const headerClass = `site-header${hidden ? ' is-hidden' : ''}${snapping ? ' is-snap' : ''}`

  return (
    <>
      <header className={headerClass}>
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="返回首页">
            <BrandMark className="brand-mark" />
            <span className="brand-text">
              <strong>{SITE.name}</strong>
              <small>技术 · 生活 · 长期主义</small>
            </span>
          </Link>

          <nav className="main-nav" aria-label="主导航">
            <Link to="/" className={isBlog ? 'nav-link active' : 'nav-link'}>
              博客
            </Link>
            {authenticated && (
              <>
                <Link to="/study" className={isStudy ? 'nav-link active' : 'nav-link'}>
                  学习
                </Link>
                {/* 顶部导航始终保留 AI 入口；页面内的悬浮窗由划词与「追问 AI」打开 */}
                <Link to="/chat" className={isChat ? 'nav-link active' : 'nav-link'}>
                  AI
                </Link>
              </>
            )}
          </nav>

          <div className="header-actions">
            {authenticated && (
              <button
                className="search-trigger"
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="搜索"
              >
                <SearchIcon className="icon" />
                <span>搜索</span>
                <kbd>/</kbd>
              </button>
            )}
            <button
              className="icon-button"
              type="button"
              onClick={toggle}
              aria-label={dark ? '切换到浅色模式' : '切换到深色模式'}
            >
              {dark ? <SunIcon className="icon" /> : <MoonIcon className="icon" />}
            </button>

            <AccountMenu />
          </div>
        </div>
      </header>
      {/* 弹层放在 header 外：header 的 backdrop-filter 会把 fixed 子元素限制在头部高度内 */}
      {authenticated && searchOpen && (
        <Suspense fallback={null}>
          <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
    </>
  )
}

export { SITE }
