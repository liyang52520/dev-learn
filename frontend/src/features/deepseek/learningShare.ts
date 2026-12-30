import { learningSource } from '../chat/context/fullReference'
import { askRichContextInPage } from '../chat/context/richContext'
import { useChatStore } from '../chat/services/chat/store'
import type { AssistantMessage, Message } from '../chat/services/chat/types'

const answerText = (message: AssistantMessage) =>
  message.blocks
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('')
    .trim()

const questionBefore = (messages: Message[], index: number, fallback: string) => {
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    const item = messages[cursor]
    if (item.role === 'user') {
      return item.userText ?? item.content ?? fallback
    }
  }
  return fallback
}

/** 引用整个问题和答案：切到这道题对应的真实对话，引用卡片与图片进输入框，不自动发送。 */
export const shareLearningAnswer = async (sessionId: string, message: AssistantMessage) => {
  const meta = message.learning
  if (!meta) return
  const session = useChatStore.getState().sessionCache[sessionId]
  const messages = session?.messages ?? []
  const index = messages.findIndex((item) => item.id === message.id)
  const source = learningSource({
    qid: meta.qid,
    title: meta.title,
    question: questionBefore(messages, index, meta.title),
    answer: answerText(message),
  })
  await askRichContextInPage(source, meta.qid)
}
