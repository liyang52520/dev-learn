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
 * 会话归属键：页面路径 + 同页内容标识（如复习页的卡片 ID）。
 * 复习页路径固定为 /review，不带 scope 时所有卡片会共用同一段会话。
 */
const originKey = (scopeKey?: string) => {
  const page = pagePath()
  return scopeKey ? `${page}#${scopeKey}` : page
}

/**
 * 引用落到哪个对话：
 * - 悬浮窗没开：找归属当前页面（含同页内容标识）的会话，没有就新建并记下来源；
 * - 悬浮窗开着：进眼前这段对话；若是空白新对话，也记下当前页面。
 */
export const resolveContextTarget = async (scopeKey?: string): Promise<string | null> => {
  // 新页面首次划词时会话列表还没加载，先等一次初始化再按来源页匹配
  await initChat()
  const key = originKey(scopeKey)
  const chat = useChatStore.getState()
  let target = chat.activeId
  if (!useDock.getState().open) {
    const existing = chat.sessions.find((session) => session.originPath === key)
    if (existing) {
      selectSession(existing.id)
      target = existing.id
    } else {
      newChat()
      setPendingOriginPath(key)
      target = null
    }
  } else if (target === null) {
    setPendingOriginPath(key)
  }
  return target
}

/** 把引用放进目标对话的输入框，并打开悬浮窗；不会自动发送。 */
export const pushContext = async (context: Omit<DraftContext, 'id'>, scopeKey?: string) => {
  const target = await resolveContextTarget(scopeKey)
  addDraftContext(target, context)
  useDock.getState().openDock()
}
