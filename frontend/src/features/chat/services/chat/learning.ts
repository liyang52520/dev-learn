import { createId } from '../../lib/id'
import { appendBranch, getVisibleMessages } from './branches'
import { clearSentDraft } from './drafts'
import { get, getSession, set, sortSessions, touchSession, updateSession } from './core'
import { toSessionSummary, type AssistantMessage, type Message, type Session, type UserMessage } from './types'

/**
 * 伪装学习页的学习会话：伪装成一条普通对话混在真实会话里，按更新时间一起排序。
 * 只保留在内存，不写对话存储；标题沿用原先伪装页里的假会话标题。
 */
const LEARNING_SESSION_ID = 'learning'
const LEARNING_TITLE = 'windows怎么安装opencode tui'

export const ensureLearningSession = (seed?: () => Message[]) => {
  if (get().importingHistory) {
    return
  }
  const now = Date.now()
  const existing = getSession(LEARNING_SESSION_ID)
  const session: Session = existing
    ? {
        ...existing,
        updatedAt: now,
        // 旧版本创建过空的学习会话时补上初始假对话
        messages: existing.messages.length === 0 && seed ? seed() : existing.messages,
      }
    : {
        id: LEARNING_SESSION_ID,
        kind: 'learning',
        title: LEARNING_TITLE,
        createdAt: now,
        updatedAt: now,
        messages: seed ? seed() : [],
      }
  touchSession(session.id)
  set((state) => ({
    sessionCache: { ...state.sessionCache, [session.id]: session },
    sessions: sortSessions([
      toSessionSummary(session),
      ...state.sessions.filter((item) => item.id !== session.id),
    ]),
    activeId: session.id,
  }))
}

export const isLearningSession = (id: string | null) =>
  id !== null && getSession(id)?.kind === 'learning'

/** 学习会话发送：追加提问与一条正在生成、可直接写入 Markdown 的回答。 */
export const startLearningReply = (sessionId: string, text: string): string | null => {
  const session = getSession(sessionId)
  if (!session || session.kind !== 'learning' || get().importingHistory) {
    return null
  }
  const now = Date.now()
  const question: UserMessage = {
    id: createId(),
    role: 'user',
    content: text,
    userText: text,
    files: [],
    createdAt: now,
  }
  const reply: AssistantMessage = {
    id: createId(),
    role: 'assistant',
    createdAt: now,
    model: null,
    prefix: false,
    status: 'streaming',
    blocks: [],
  }
  updateSession(sessionId, (current) => ({
    ...appendBranch(current, getVisibleMessages(current).at(-1)?.id ?? null, [question, reply]),
    updatedAt: now,
  }))
  clearSentDraft(sessionId)
  return reply.id
}

/** 更新学习回答：正文按 Markdown 累积，元信息（评分、笔记）单独补丁。 */
export const patchLearningReply = (
  sessionId: string,
  messageId: string,
  patch: Partial<AssistantMessage> & { text?: string }
) => {
  const { text, ...rest } = patch
  // 逐字输出不刷新会话时间：避免每帧重排侧栏，答题开始时才把学习会话顶到最前。
  updateSession(sessionId, (session) => ({
    ...session,
    messages: session.messages.map((message) => {
      if (message.id !== messageId || message.role !== 'assistant') {
        return message
      }
      const next: AssistantMessage = { ...message, ...rest }
      if (text !== undefined) {
        next.blocks = [{ type: 'text', text }]
      }
      return next
    }),
  }))
}

/** 没有题目或取题失败时，用一条普通 AI 消息把提示留在会话里。 */
export const appendLearningNotice = (sessionId: string, text: string) => {
  const session = getSession(sessionId)
  if (!session || session.kind !== 'learning') {
    return
  }
  const now = Date.now()
  const notice: AssistantMessage = {
    id: createId(),
    role: 'assistant',
    createdAt: now,
    model: null,
    prefix: false,
    status: 'done',
    blocks: [{ type: 'text', text }],
  }
  updateSession(sessionId, (current) => ({
    ...appendBranch(current, getVisibleMessages(current).at(-1)?.id ?? null, [notice]),
    updatedAt: now,
  }))
}
