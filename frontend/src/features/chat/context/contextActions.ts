import { addDraftContext, type DraftContext } from '../services/chat/drafts'
import {
  initChat,
  newChat,
  selectSession,
  setPendingOriginPath,
  useChatStore,
} from '../services/chat/store'
import { useDock } from '../dock/dockState'

/** 去掉部署子路径，页面归属只记录站内路径。 */
export const pagePath = () => {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
  const path = window.location.pathname
  return (base && path.startsWith(base) ? path.slice(base.length) : path) || '/'
}

/**
 * 引用落到哪个对话：
 * - 悬浮窗没开：找归属当前页面的会话，没有就新建并记下来源；
 * - 悬浮窗开着：进眼前这段对话；若是空白新对话，也记下当前页面。
 */
export const resolveContextTarget = async (): Promise<string | null> => {
  // 新页面首次划词时会话列表还没加载，先等一次初始化再按来源页匹配
  await initChat()
  const page = pagePath()
  const chat = useChatStore.getState()
  let target = chat.activeId
  if (!useDock.getState().open) {
    const existing = chat.sessions.find((session) => session.originPath === page)
    if (existing) {
      selectSession(existing.id)
      target = existing.id
    } else {
      newChat()
      setPendingOriginPath(page)
      target = null
    }
  } else if (target === null) {
    setPendingOriginPath(page)
  }
  return target
}

/** 把引用放进目标对话的输入框，并打开悬浮窗；不会自动发送。 */
export const pushContext = async (context: Omit<DraftContext, 'id'>) => {
  const target = await resolveContextTarget()
  addDraftContext(target, context)
  useDock.getState().openDock()
}
