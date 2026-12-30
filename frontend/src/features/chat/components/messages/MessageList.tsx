import { useMemo, useState } from 'react'
import { useIsMobile } from '../../app/viewport'
import {
  buildMessageVersions,
  getVisibleMessages,
  type MessageVersions,
} from '../../services/chat/branches'
import type { Message } from '../../services/chat/types'
import { AssistantMessage } from './AssistantMessage'
import { MessageNav, type MessageNavItem } from './MessageNav'
import { ScrollToBottomContext } from './scrollContext'
import { UserMessage } from './UserMessage'
import { useMessageScroll } from './useMessageScroll'
import type { Session } from '../../services/chat/types'
import styles from './MessageList.module.css'

/**
 * 会话共用可重试的附件上传失败入口，覆盖当前提问与历史消息中的附件。
 * 点击后按失败的回答重新补传附件并请求。
 */
const getUploadRetryId = (messages: Message[], streaming: boolean) => {
  const last = messages.at(-1)
  return !streaming &&
    last?.role === 'assistant' &&
    last.status === 'error' &&
    last.error?.kind === 'upload' &&
    last.error.retryable
    ? last.id
    : null
}

const EMPTY_VERSIONS: MessageVersions = { ids: [], index: -1 }

export const MessageList = ({
  session,
  streaming,
  footer,
  learning = false,
  quickNav = false,
  renderExtra,
  onEditQuestion,
}: {
  session: Session
  streaming: boolean
  footer: React.ReactNode
  /** 学习会话：回答下方渲染评分、撤销与笔记入口 */
  learning?: boolean
  /** 右侧提问快速跳转：两条以上用户提问时出现 */
  quickNav?: boolean
  renderExtra?: (message: Extract<Message, { role: 'assistant' }>) => React.ReactNode
  /** 伪装页：学习提问的铅笔按钮按题目 qid 打开题库后台 */
  onEditQuestion?: (qid: string) => void
}) => {
  const isMobile = useIsMobile()
  const messages = getVisibleMessages(session)
  const [previousVersions, setPreviousVersions] = useState(() =>
    buildMessageVersions(session, new Map())
  )
  const versions = useMemo(
    () => buildMessageVersions(session, previousVersions),
    [session, previousVersions]
  )
  if (versions !== previousVersions) {
    setPreviousVersions(versions)
  }
  const { scrollRef, contentRef, scrollToBottom, selectVersion } = useMessageScroll({
    sessionId: session.id,
    lastMessageId: messages.at(-1)?.id,
    isMobile,
    streaming,
  })

  const lastIndex = messages.length - 1
  const uploadRetryId = getUploadRetryId(messages, streaming)
  const questionEdit = (message: Message) => {
    if (!learning || !onEditQuestion) {
      return undefined
    }
    const index = session.messages.findIndex((item) => item.id === message.id)
    if (index < 0) {
      return undefined
    }
    for (let cursor = index + 1; cursor < session.messages.length; cursor += 1) {
      const next = session.messages[cursor]
      if (next.role === 'user') break
      const qid = next.role === 'assistant' ? next.learning?.qid : undefined
      if (qid) {
        return () => onEditQuestion(qid)
      }
    }
    return undefined
  }
  const navItems: MessageNavItem[] = messages.flatMap((message) =>
    message.role === 'user'
      ? [{ id: message.id, title: (message.userText ?? message.content).trim() }]
      : []
  )
  return (
    <ScrollToBottomContext.Provider value={scrollToBottom}>
      <div ref={isMobile ? undefined : scrollRef} className={styles.container}>
        <div ref={isMobile ? scrollRef : undefined} className={styles.scroll}>
          <div ref={contentRef} className={styles.column}>
            {messages.map((message, index) =>
              message.role === 'user' ? (
                <UserMessage
                  key={message.id}
                  sessionId={session.id}
                  message={message}
                  retryUploadId={uploadRetryId}
                  isFirst={index === 0}
                  isLast={index === lastIndex || index === lastIndex - 1}
                  busy={streaming}
                  versions={versions.get(message.id) ?? EMPTY_VERSIONS}
                  onSelectVersion={selectVersion}
                  editInert={learning}
                  onEditQuestion={questionEdit(message)}
                />
              ) : (
                <AssistantMessage
                  key={message.id}
                  sessionId={session.id}
                  message={message}
                  isLast={index === lastIndex}
                  streaming={streaming && index === lastIndex}
                  busy={streaming}
                  versions={versions.get(message.id) ?? EMPTY_VERSIONS}
                  onSelectVersion={selectVersion}
                  learning={learning}
                  extra={renderExtra ? renderExtra(message) : undefined}
                />
              )
            )}
          </div>
        </div>
        {footer}
        {quickNav ? (
          <MessageNav
            key={session.id}
            items={navItems}
            scrollRef={scrollRef}
            isMobile={isMobile}
          />
        ) : null}
      </div>
    </ScrollToBottomContext.Provider>
  )
}
