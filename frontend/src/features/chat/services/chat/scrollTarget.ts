/**
 * 搜索结果点击后，会话需要先异步加载再渲染消息；用模块级的一次性目标把「要定位到哪条消息」
 * 传给 MessageList，渲染完成后消费并滚动，避免为一次性交互引入全局 store。
 */
let target: { sessionId: string; messageId: string } | null = null

export const setScrollTarget = (sessionId: string, messageId: string) => {
  target = { sessionId, messageId }
}

export const peekScrollTarget = (sessionId: string): string | null =>
  target && target.sessionId === sessionId ? target.messageId : null

export const takeScrollTarget = (sessionId: string): string | null => {
  if (!target || target.sessionId !== sessionId) {
    return null
  }
  const { messageId } = target
  target = null
  return messageId
}
