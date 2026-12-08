import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { logout } from './api'
import { BrandMark } from '@/shared/components/BrandMark'
import { LogoutIcon, MoonIcon, SettingsIcon, SunIcon } from '@/shared/components/Icons'
import { useDocumentTitle, useTheme } from '@/shared/hooks'

/** 后台各分区在标签页里的名字；编辑与预览页会等数据加载后再覆盖成文章标题。 */
const SECTION_TITLES = [
  ['/admin/study', '学习与统计'],
  ['/admin/chat', 'AI 对话设置'],
  ['/admin/backup', '数据备份'],
  ['/admin/edit', '编辑文章'],
  ['/admin/preview', '预览'],
] as const

export function AdminTopbar() {
  const { pathname } = useLocation()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const client = useQueryClient()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const section = SECTION_TITLES.find(([prefix]) => pathname.startsWith(prefix))
  useDocumentTitle(section?.[1] ?? '文章管理')

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const isPosts = pathname === '/admin' || pathname.startsWith('/admin/edit') || pathname.startsWith('/admin/preview')

  const signOut = async () => {
    setLoggingOut(true)
    try {
      await logout()
    } catch {
      // cookie 可能已经失效，仍然离开当前页面。
    }
    client.clear()
    navigate('/admin/login', { replace: true })
  }

  return (
    <header className="admin-topbar">
      <Link to="/admin" className="admin-brand">
        <BrandMark className="admin-mark" />
        <strong>Studio</strong>
        <em>内容管理</em>
      </Link>
      <nav>
        <Link to="/admin" className={isPosts ? 'is-active' : undefined}>
          文章
        </Link>
        <Link to="/admin/study" className={pathname.startsWith('/admin/study') ? 'is-active' : undefined}>
          学习
        </Link>
        <Link to="/admin/chat" className={pathname.startsWith('/admin/chat') ? 'is-active' : undefined}>
          AI
        </Link>
        <Link to="/admin/backup" className={pathname.startsWith('/admin/backup') ? 'is-active' : undefined}>
          备份
        </Link>
      </nav>
      <div className="admin-topbar-right">
        <button
          type="button"
          className="icon-button"
          onClick={toggle}
          aria-label={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
        >
          {theme === 'dark' ? <SunIcon className="icon" /> : <MoonIcon className="icon" />}
        </button>
        <div className="account-menu-wrap" ref={menuRef}>
          <button
            className={menuOpen ? 'icon-button is-open' : 'icon-button'}
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="设置与账户"
          >
            <SettingsIcon className="icon" />
          </button>
          {menuOpen && (
            <div className="account-menu" role="menu">
              <p className="account-menu-label">站点管理</p>
              <Link role="menuitem" to="/" onClick={() => setMenuOpen(false)}>
                返回站点
              </Link>
              <div className="account-menu-sep" />
              <button
                role="menuitem"
                type="button"
                className="account-menu-danger"
                onClick={() => void signOut()}
                disabled={loggingOut}
              >
                <LogoutIcon className="icon" />
                {loggingOut ? '退出中…' : '退出登录'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
