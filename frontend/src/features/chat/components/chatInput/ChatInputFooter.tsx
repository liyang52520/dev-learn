import clsx from 'clsx'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useTranslate } from '../../i18n/index'
import {
  IconGlobeLanguageOutline14,
  IconPaperclipOutline16,
  IconSendOutline16,
  IconStopFill16,
  IconThinkOutline14,
} from '../base/icons'
import { IconButton } from '../base/IconButton'
import { Tooltip } from '../base/Tooltip'
import { VoiceButton } from './VoiceButton'
import styles from './ChatInput.module.css'

/** 输入框底部工具行：深度思考/智能搜索开关、语音、附件与发送。 */
export const ChatInputFooter = ({
  inert,
  thinking,
  search,
  importingHistory,
  streaming,
  sessionId,
  canSend,
  onToggleThinking,
  onToggleSearch,
  voice,
  onToggleVoice,
  onAttachClick,
  fileInputRef,
  accept,
  onFilesSelected,
  onStop,
  onSend,
}: {
  inert: boolean
  thinking: boolean
  search: boolean
  importingHistory: boolean
  streaming: boolean
  sessionId: string | null
  canSend: boolean
  onToggleThinking: () => void
  onToggleSearch: () => void
  voice: {
    status: 'idle' | 'recording' | 'transcribing'
    available: boolean
    seconds: number
  }
  onToggleVoice: () => void
  onAttachClick: () => void
  fileInputRef: RefObject<HTMLInputElement | null>
  accept: string
  onFilesSelected: (files: File[]) => void
  onStop: () => void
  onSend: () => void
}) => {
  const t = useTranslate()
  const togglesRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const toggles = togglesRef.current
    if (!toggles) {
      return
    }

    const updateLabels = () => {
      toggles.classList.remove(styles.collapsedToggles)
      toggles.classList.toggle(styles.collapsedToggles, toggles.scrollWidth > toggles.clientWidth)
    }

    updateLabels()
    const observer = new ResizeObserver(updateLabels)
    observer.observe(toggles)
    return () => observer.disconnect()
  }, [t])

  return (
    <div className={styles.functionRow}>
      <div ref={togglesRef} className={styles.toggles}>
        <Tooltip content={inert ? t('thinkingSwitch') : t('deactivatedThinkTooltip')}>
          <button
            type="button"
            className={clsx(styles.toggle, thinking && styles.selected)}
            aria-label={t('thinkingSwitch')}
            aria-pressed={thinking}
            onClick={inert ? undefined : onToggleThinking}
          >
            <IconThinkOutline14 />
            <span className={styles.toggleLabel}>{t('thinkingSwitch')}</span>
          </button>
        </Tooltip>
        <Tooltip content={inert ? t('search') : t('deactivatedSearchTooltip')}>
          <button
            type="button"
            className={clsx(styles.toggle, search && styles.selected)}
            aria-label={t('search')}
            aria-pressed={search}
            onClick={inert ? undefined : onToggleSearch}
          >
            <IconGlobeLanguageOutline14 />
            <span className={styles.toggleLabel}>{t('search')}</span>
          </button>
        </Tooltip>
      </div>
      <div className={styles.right}>
        <VoiceButton
          status={voice.status}
          disabled={!voice.available}
          seconds={voice.seconds}
          onClick={onToggleVoice}
        />
        <IconButton
          size="m"
          tone="primary"
          icon={<IconPaperclipOutline16 />}
          tooltip={t('uploadFile')}
          disabled={importingHistory}
          onClick={onAttachClick}
        />
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          accept={accept}
          onChange={(event) => {
            onFilesSelected(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
        {streaming && sessionId ? (
          <button
            type="button"
            className={styles.sendButton}
            aria-label={t('chatInputStopButtonTooltip')}
            onClick={onStop}
          >
            <IconStopFill16 />
          </button>
        ) : (
          <button
            type="button"
            className={clsx(styles.sendButton, !canSend && styles.disabled)}
            aria-label={t('send')}
            aria-disabled={!canSend}
            onClick={onSend}
          >
            <IconSendOutline16 />
          </button>
        )}
      </div>
    </div>
  )
}
