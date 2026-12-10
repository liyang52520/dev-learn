import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { sitePath, useSessionRoute } from '../services/chat/sessionRoute'

/** 站点全页对话：`/chat` 是新建对话，`/chat/<id>` 是打开某段对话（basename 由路由处理）。 */
const CHAT_BASE = '/chat'

/** 全页对话的地址同步：地址决定打开哪段会话，切换/新建/删除再改写地址。 */
export const useChatSessionRoute = () => {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const push = useCallback((to: string) => void navigate(to), [navigate])
  const replace = useCallback((to: string) => void navigate(to, { replace: true }), [navigate])
  const readPath = useCallback(() => sitePath(window.location.pathname), [])

  useSessionRoute({
    base: CHAT_BASE,
    path: pathname.replace(/\/+$/, '') || '/',
    readPath,
    push,
    replace,
  })
}
