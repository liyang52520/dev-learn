import clsx from 'clsx'

import { useLocation } from 'react-router-dom'

import {
  moveDraftToNewChat,
  removeDraftContext,
  type DraftContext,
} from '../../services/chat/drafts'
import { newChat, setPendingOriginPath, useChatStore } from '../../services/chat/store'
import { IconCloseFill14, IconEditOutline16, IconPaperclipOutline16 } from '../base/icons'
import cardStyles from '../files/FileCard.module.css'
import styles from './ChatInput.module.css'

const excerpt = (text: string) => (text.length > 120 ? `${text.slice(0, 120)}…` : text)

/** 输入框上方的引用卡片：样式与附件卡片一致，可点开原文、可移除。 */
export const DraftContexts = ({
  sessionId,
  items,
}: {
  sessionId: string | null
  items: DraftContext[]
}) => {
  const location = useLocation()
  const hasMessages = useChatStore((state) => {
    if (sessionId === null) {
      return false
    }
    const session = state.sessionCache[sessionId]
    return (session?.messages.length ?? 0) > 0
  })

  if (items.length === 0) {
    return null
  }

  const escape = () => {
    const page = location.pathname.startsWith('/chat') ? null : location.pathname
    newChat()
    setPendingOriginPath(page)
    moveDraftToNewChat(sessionId)
  }

  return (
    <>
      {items.map((item) => {
        const kind = item.kind === 'question' ? '题目' : '引用'
        const open = item.url
          ? () => window.open(item.url, '_blank', 'noopener,noreferrer')
          : undefined
        return (
          <div
            key={item.id}
            className={clsx(cardStyles.card, cardStyles.editable, open && cardStyles.clickable)}
            title={`${kind}：${item.title}\n${item.text}`}
            onClick={open}
          >
            <div className={cardStyles.icon}>
              {item.kind === 'question' ? <IconEditOutline16 /> : <IconPaperclipOutline16 />}
            </div>
            <div className={cardStyles.content}>
              <div className={cardStyles.caption}>{item.title}</div>
              <div className={cardStyles.subCaption}>
                {kind} · {excerpt(item.text)}
              </div>
            </div>
            <button
              type="button"
              className={cardStyles.remove}
              aria-label="移除引用"
              onClick={(event) => {
                event.stopPropagation()
                removeDraftContext(sessionId, item.id)
              }}
            >
              <IconCloseFill14 />
            </button>
          </div>
        )
      })}
      {hasMessages ? (
        <button type="button" className={styles.contextNew} onClick={escape}>
          另起对话
        </button>
      ) : null}
    </>
  )
}
