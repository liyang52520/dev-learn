import clsx from 'clsx'
import { useEffect, useSyncExternalStore, type ReactNode } from 'react'

import './app/theme.css'
import './app/global.css'

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

const isDark = () => document.documentElement.classList.contains('dark')

/** 聊天区跟随站点明暗主题，不单独维护自己的主题开关。 */
export const ChatSurface = ({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}) => {
  const dark = useSyncExternalStore(subscribe, isDark)

  useEffect(() => {
    // 挂到根元素，让弹窗、菜单等 portal 也能继承聊天色板。
    const root = document.documentElement
    if (dark) {
      root.setAttribute('data-ds-dark-theme', 'dark')
    } else {
      root.removeAttribute('data-ds-dark-theme')
    }
    return () => root.removeAttribute('data-ds-dark-theme')
  }, [dark])

  return (
    <div className={clsx('chat-scope', dark && 'dark', className)} style={style}>
      {children}
    </div>
  )
}

