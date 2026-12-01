import { addDraftContext, clearDraft, type DraftContext } from '../services/chat/drafts'
import { initChat, newChat, selectSession, useChatStore } from '../services/chat/store'
import { useDock } from '../dock/dockState'

/** 去掉部署子路径，页面归属只记录站内路径。 */
const pagePath = () => {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
  const path = window.location.pathname
  return (base && path.startsWith(base) ? path.slice(base.length) : path) || '/'
}

/**
 * 本次页面访问内的「当前对话」记忆，不落盘：
 * - 同一个页面、同一道题，问 AI 一直沿用这段对话；
 * - 换页面或换题目后，下一次问 AI 重新开一段；
 * - 手动新增对话或另起对话后，下一条引用落到新对话里。
 */
let activeScope: string | null = null
let activeTarget: string | null = null

const scopeKey = (scope?: string) => {
  const page = pagePath()
  return scope ? `${page}#${scope}` : page
}

/** 换页或换题时清空记忆，下一回问 AI 重新开一段。 */
export const resetContextScope = () => {
  activeScope = null
  activeTarget = null
}

// 手动开新对话时清空目标；切到真实会话时同步目标。学习会话不参与记忆。
useChatStore.subscribe((state) => {
  if (state.activeId === null) {
    activeTarget = null
    return
  }
  const session = state.sessions.find((item) => item.id === state.activeId)
  if (session && session.kind !== 'learning') {
    activeTarget = state.activeId
  }
})

/** 同一页面/题目沿用当前对话；换页或换题则重新开一段。 */
const resolveTarget = (key: string): string | null => {
  const chat = useChatStore.getState()
  if (activeScope === key) {
    if (activeTarget && chat.sessions.some((session) => session.id === activeTarget)) {
      selectSession(activeTarget)
      return activeTarget
    }
    const current = chat.activeId
      ? chat.sessions.find((session) => session.id === chat.activeId)
      : undefined
    if (current && current.kind !== 'learning') {
      return chat.activeId
    }
    newChat()
    return null
  }
  activeScope = key
  activeTarget = null
  newChat()
  // 上一页没发出去的引用/文字留在空白草稿里；新页面校验时先丢掉，避免串页
  clearDraft(null)
  return null
}

/** 只解析这次引用该落到哪段对话，不添加内容（图片上传等需要先拿到目标会话）。 */
export const resolveContextTarget = async (scope?: string): Promise<string | null> => {
  await initChat()
  return resolveTarget(scopeKey(scope))
}

/** 把引用放进目标对话的输入框，并打开悬浮窗；不会自动发送。 */
export const pushContext = async (
  context: Omit<DraftContext, 'id'>,
  scope?: string
) => {
  const target = await resolveContextTarget(scope)
  addDraftContext(target, context)
  useDock.getState().openDock()
}

/**
 * 对话内划词追问：不开悬浮窗，直接切到当前题目这段对话；
 * 换题后重新开一段。选中的文字作为引用进入输入框，不会自动发送。
 */
export const askContextInPage = async (
  context: Omit<DraftContext, 'id'>,
  scope?: string
) => {
  await initChat()
  const target = resolveTarget(scopeKey(scope))
  addDraftContext(target, context)
}
