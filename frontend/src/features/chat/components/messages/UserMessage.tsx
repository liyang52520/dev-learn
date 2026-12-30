import { useTranslate } from '../../i18n/index'
import clsx from 'clsx'
import { memo, useLayoutEffect, useRef, useState } from 'react'
import { useIsMobile } from '../../app/viewport'
import { IconEditOutline16, IconPaperclipOutline16 } from '../base/icons'
import cardStyles from '../files/FileCard.module.css'
import { editMessage, retryUpload } from '../../services/chat/store'
import { stopReadAloud } from '../../services/speech/readAloud'
import type { UserMessage as UserMessageType } from '../../services/chat/types'
import { Button } from '../base/Button'
import { IconButton } from '../base/IconButton'
import {
  BranchSwitcher,
  type MessageVersions,
  type SelectMessageVersion,
} from './BranchSwitcher'
import { MessageFile } from './MessageFile'
import { CopyButton } from './CopyButton'
import styles from './UserMessage.module.css'

export const UserMessage = memo(function UserMessage({
  sessionId,
  message,
  retryUploadId,
  isFirst,
  isLast,
  busy,
  versions,
  onSelectVersion,
  editInert = false,
  onEditQuestion,
}: {
  sessionId: string
  message: UserMessageType
  /** 回答因补传附件失败可重试时为该回答 id */
  retryUploadId: string | null
  isFirst: boolean
  isLast: boolean
  busy: boolean
  versions: MessageVersions
  onSelectVersion: SelectMessageVersion
  /** 伪装页：学习会话的编辑按钮保留外观，但点击不进入编辑 */
  editInert?: boolean
  /** 伪装页：学习提问的编辑按钮改为编辑题目（新标签页打开） */
  onEditQuestion?: () => void
}) {
  const t = useTranslate()
  const editTip = onEditQuestion ? '编辑这道题（新标签页打开）' : t('editMessage')
  const display = message.userText ?? message.content
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(display)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const isMobile = useIsMobile()
  const canSend =
    !busy &&
    (draft.trim() !== '' || message.files.length > 0 || (message.quotes?.length ?? 0) > 0)

  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (editing && textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 202)}px`
    }
  }, [editing, draft])

  const sendEdit = () => {
    if (canSend && editMessage(sessionId, message.id, draft.trim())) {
      stopReadAloud()
      setEditing(false)
    }
  }

  return (
    <div className={clsx(styles.container, isFirst && styles.isFirst)} data-message-id={message.id}>
      {message.files.length > 0 ? (
        <div
          className={clsx(
            styles.files,
            message.files.some((file) => !file.isImage) && styles.filesWithDocuments
          )}
        >
          {message.files.map((file) => (
            <MessageFile
              key={file.id}
              file={file}
              onRetry={retryUploadId ? () => retryUpload(sessionId, retryUploadId) : null}
            />
          ))}
        </div>
      ) : null}
      {message.quotes && message.quotes.length > 0 ? (
        <div className={styles.quotes}>
          {message.quotes.map((quote, index) => {
            const kind =
              quote.kind === 'question' ? '题目' : quote.kind === 'article' ? '文章' : '引用'
            const open = quote.url
              ? () => window.open(quote.url, '_blank', 'noopener,noreferrer')
              : undefined
            return (
              <div
                key={`${quote.title}-${index}`}
                className={clsx(cardStyles.card, open && cardStyles.clickable)}
                title={`${kind}：${quote.title}\n${quote.text}`}
                onClick={open}
              >
                <div className={cardStyles.icon}>
                  {quote.kind === 'question' ? (
                    <IconEditOutline16 />
                  ) : (
                    <IconPaperclipOutline16 />
                  )}
                </div>
                <div className={cardStyles.content}>
                  <div className={cardStyles.caption}>{quote.title}</div>
                  <div className={cardStyles.subCaption}>
                    {kind} ·{' '}
                    {quote.text.length > 120 ? `${quote.text.slice(0, 120)}…` : quote.text}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : null}
      {editing ? (
        <div className={styles.editor}>
          <textarea
            ref={textareaRef}
            className={styles.textarea}
            aria-label={t('editMessage')}
            autoFocus
            rows={1}
            value={draft}
            disabled={busy}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) {
                return
              }
              if (event.key === 'Escape') {
                setEditing(false)
              } else if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !isMobile) {
                event.preventDefault()
                sendEdit()
              }
            }}
          />
          <div className={styles.editorActions}>
            <Button size="s" variant="outlined" onClick={() => setEditing(false)}>
              {t('cancel')}
            </Button>
            <Button size="s" disabled={!canSend} onClick={sendEdit}>
              {t('send')}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {display ? <div className={styles.bubble}>{display}</div> : null}
          <div className={styles.bottom}>
            <div className={clsx(styles.actions, isLast && styles.alwaysShow)}>
              {display ? <CopyButton text={display} /> : null}
              <IconButton
                icon={<IconEditOutline16 />}
                tooltip={editTip}
                tooltipPlacement="bottom"
                disabled={busy && !onEditQuestion}
                onClick={() => {
                  if (onEditQuestion) {
                    onEditQuestion()
                    return
                  }
                  if (editInert) {
                    return
                  }
                  setDraft(display)
                  setEditing(true)
                }}
              />
            </div>
            <BranchSwitcher versions={versions} disabled={busy} onSelect={onSelectVersion} />
          </div>
        </>
      )}
    </div>
  )
})
