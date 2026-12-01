import { getVisibleMessages } from './branches'
import { loadSession } from './db'
import type { ReplyBlock, Session, SessionSummary } from './types'

/** 会话正文里可用于检索的一段文本；messageId 用于点击结果后定位消息 */
type IndexedMessage = { id: string; text: string }

type IndexedSession = {
  summary: SessionSummary
  messages: IndexedMessage[]
}

export type SessionSearchHit = {
  summary: SessionSummary
  /** 命中正文时对应的消息 id；只命中标题时为 null */
  messageId: string | null
  /** 命中位置附近的片段；只命中标题时取正文开头 */
  snippet: string
}

const blockText = (block: ReplyBlock): string => {
  if (block.type === 'text') {
    return block.text
  }
  if (block.type === 'thinking') {
    return block.thinking
  }
  return ''
}

/** 消息正文：用户输入、页面引用与回答文本；附件名也算可检索内容 */
const messageText = (session: Session): IndexedMessage[] =>
  getVisibleMessages(session).map((message) => {
    if (message.role === 'user') {
      const parts = [message.userText ?? message.content]
      for (const quote of message.quotes ?? []) {
        parts.push(quote.title, quote.text)
      }
      for (const file of message.files) {
        parts.push(file.name)
      }
      return { id: message.id, text: parts.join('\n') }
    }
    return { id: message.id, text: message.blocks.map(blockText).join('\n') }
  })

let cache: Map<string, IndexedSession> | null = null
let cacheKey = ''

const keyOf = (summaries: SessionSummary[]) =>
  summaries.map((summary) => `${summary.id}:${summary.updatedAt}`).join('|')

/**
 * 会话列表只带标题，正文要逐条读取；单用户数据量不大，分 4 路并发读完并缓存，
 * 同一批会话（id + updatedAt 未变）重复打开搜索时不再请求。
 */
export const loadSearchIndex = async (summaries: SessionSummary[]): Promise<Map<string, IndexedSession>> => {
  const key = keyOf(summaries)
  if (cache && cacheKey === key) {
    return cache
  }
  const next = new Map<string, IndexedSession>()
  const queue = [...summaries]
  const worker = async () => {
    for (let summary = queue.shift(); summary; summary = queue.shift()) {
      let messages: IndexedMessage[] = []
      try {
        const session = await loadSession(summary.id)
        messages = session ? messageText(session) : []
      } catch {
        // 单个会话读取失败不影响其他结果
      }
      next.set(summary.id, { summary, messages })
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  cache = next
  cacheKey = key
  return next
}

const excerpt = (text: string, query: string): string => {
  const index = text.toLowerCase().indexOf(query)
  if (index === -1) {
    return text.replace(/\s+/g, ' ').trim().slice(0, 80)
  }
  const start = Math.max(0, index - 32)
  const end = Math.min(text.length, index + query.length + 64)
  const body = text.slice(start, end).replace(/\s+/g, ' ').trim()
  return `${start > 0 ? '…' : ''}${body}${end < text.length ? '…' : ''}`
}

export const searchSessions = (
  index: Map<string, IndexedSession>,
  rawQuery: string,
  limit = 50
): SessionSearchHit[] => {
  const query = rawQuery.trim().toLowerCase()
  if (!query) {
    return []
  }
  const hits: SessionSearchHit[] = []
  for (const { summary, messages } of index.values()) {
    const titleIndex = (summary.title || '').toLowerCase().indexOf(query)
    if (titleIndex !== -1) {
      const first = messages.find((message) => message.text.trim())
      hits.push({
        summary,
        messageId: null,
        snippet: first ? excerpt(first.text, query) : ''
      })
      continue
    }
    const matched = messages.find((message) => message.text.toLowerCase().includes(query))
    if (matched) {
      hits.push({ summary, messageId: matched.id, snippet: excerpt(matched.text, query) })
    }
  }
  return hits.sort((a, b) => b.summary.updatedAt - a.summary.updatedAt).slice(0, limit)
}
