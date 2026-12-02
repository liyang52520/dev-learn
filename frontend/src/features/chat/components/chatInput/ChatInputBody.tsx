import clsx from 'clsx'
import type { ClipboardEvent, KeyboardEvent, RefObject } from 'react'
import { useTranslate } from '../../i18n/index'
import type { DraftContext, DraftAttachment } from '../../services/chat/drafts'
import { DraftAttachments } from './DraftAttachments'
import { DraftContexts } from './DraftContexts'
import { Spectrum } from './Spectrum'
import styles from './ChatInput.module.css'

/** 输入框上半部分：引用/附件预览、自适应高度文本区与语音波形。 */
export const ChatInputBody = ({
  sessionId,
  text,
  onChange,
  textareaRef,
  recording,
  isMobile,
  importingHistory,
  contexts,
  attachments,
  onRetryFile,
  onRemoveFile,
  getAnalyser,
  onKeyDown,
  onPaste,
}: {
  sessionId: string | null
  text: string
  onChange: (value: string) => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
  recording: boolean
  isMobile: boolean
  importingHistory: boolean
  contexts: DraftContext[]
  attachments: DraftAttachment[]
  onRetryFile: (id: string) => void
  onRemoveFile: (id: string) => void
  getAnalyser: () => AnalyserNode | null | undefined | undefined
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void
}) => {
  const t = useTranslate()
  return (
    <>
      {contexts.length > 0 || attachments.length > 0 ? (
        <div className={styles.attachments}>
          <DraftContexts sessionId={sessionId} items={contexts} />
          <DraftAttachments items={attachments} onRetry={onRetryFile} onRemove={onRemoveFile} />
        </div>
      ) : null}
      <div className={styles.textareaWrapper}>
        <textarea
          ref={textareaRef}
          className={clsx(styles.textarea, recording && isMobile && styles.textareaHidden)}
          placeholder={t('chatInputPlaceholderChat')}
          rows={2}
          autoFocus={!isMobile}
          disabled={importingHistory}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          onMouseDown={(event) => {
            if (isMobile && event.button === 0 && document.activeElement !== event.currentTarget) {
              event.preventDefault()
              event.currentTarget.focus({ preventScroll: true })
            }
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
        />
        {recording && isMobile ? (
          <Spectrum getAnalyser={() => getAnalyser() ?? null} />
        ) : null}
        <div className={styles.mirror} aria-hidden>
          {`${text}\n`}
        </div>
      </div>
    </>
  )
}
