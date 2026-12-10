import { useCallback, useEffect, useState } from 'react'

import { absoluteBase, readSessionId, useSessionRoute } from '../chat/services/chat/sessionRoute'

/**
 * 伪装页的会话地址：`/disguise/chat` 是新建对话，`/disguise/chat/<id>` 是打开某段对话。
 * 独立入口没有路由上下文，一段 History API 就够，顺便让浏览器前进/后退与直接粘贴地址都能用。
 */
const BASE = absoluteBase('disguise/chat')

const readPath = () => window.location.pathname.replace(/\/+$/, '') || '/'

export const useDisguiseSessionRoute = () => {
  const [path, setPath] = useState(readPath)

  useEffect(() => {
    const onPop = () => setPath(readPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const go = useCallback((to: string, replace: boolean) => {
    if (replace) {
      window.history.replaceState(null, '', to)
    } else {
      window.history.pushState(null, '', to)
    }
    setPath(readPath())
  }, [])

  const push = useCallback((to: string) => go(to, false), [go])
  const replace = useCallback((to: string) => go(to, true), [go])

  // 落地在 `/disguise/` 这类非会话地址时先补成新对话地址，保证地址栏从一开始就有意义
  useEffect(() => {
    if (readSessionId(path, BASE) === null && path !== BASE) {
      go(BASE, true)
    }
  }, [path, go])

  useSessionRoute({ base: BASE, path, readPath, push, replace })
}
