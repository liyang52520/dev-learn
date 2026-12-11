import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { LogoutIcon, SettingsIcon } from '@/shared/components/Icons'

import { logout } from '../api'
import { useAuth } from './useAuth'

/** 顶栏右侧账户区：未登录只留一个登录入口，登录后才露出后台与退出。 */
export function AccountMenu() {
  const { authenticated } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!authenticated) {
    return (
      <Link className="nav-link" to="/admin/login">
        登录
      </Link>
    )
  }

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
    <div className="account-menu-wrap" ref={ref}>
      <button
        className={open ? 'icon-button is-open' : 'icon-button'}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="设置与账户"
      >
        <SettingsIcon className="icon" />
      </button>
      {open && (
        <div className="account-menu" role="menu">
          <p className="account-menu-label">站点管理</p>
          <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>
            设置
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
  )
}
