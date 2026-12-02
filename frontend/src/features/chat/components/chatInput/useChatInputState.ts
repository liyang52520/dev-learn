import { useCallback, useEffect, useRef } from 'react'
import { useIsMobile } from '../../app/viewport'
import { useSettings } from '../../services/settings'
import { sendMessage, stopReply, useChatStore } from '../../services/chat/store'
import {
  addDraftFiles,
  EMPTY_DRAFT,
  getDraft,
  prepareDraftMessage,
  removeDraftAttachment,
  retryDraftAttachment,
  setDraftText,
  useDrafts,
} from '../../services/chat/drafts'
import { stopReadAloud } from '../../services/speech/readAloud'
import { showToast } from '../base/toastState'
import { useUploads } from '../../services/attachments'
import { useFileDrop } from './DragMask'
import { useVoiceInput } from './useVoiceInput'

type ChatInputProps = {
  sessionId: string | null
  /** 伪装学习页：附件按钮改为抽题，发送改为提交学习答案 */
  onAttach?: () => void
  onSend?: () => void
  /** 学习答案输出中：发送按钮保持禁用，但不显示停止按钮 */
  busy?: boolean
}

/** 输入框的全部状态与动作；视图层只负责拼装。 */
export const useChatInputState = ({ sessionId, onAttach, onSend, busy }: ChatInputProps) => {
  // 附件按钮被替换成抽题时（伪装学习页），语音与思考/搜索只保留外观
  const inert = onAttach !== undefined
  const draft = useDrafts((state) => state.drafts.get(sessionId) ?? EMPTY_DRAFT)
  const { text, attachments, contexts } = draft
  const setText = (value: string) => setDraftText(sessionId, value)
  const draftReady = useUploads((state) => prepareDraftMessage(draft, state.tasks) !== null)
  const streaming = useChatStore(
    (state) => sessionId !== null && Object.hasOwn(state.streaming, sessionId)
  )
  const thinking = useSettings((state) => state.thinking)
  const search = useSettings((state) => state.search)
  const importingHistory = useChatStore((state) => state.importingHistory)
  const isMobile = useIsMobile()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const acceptFiles = (files: File[]) => {
    if (inert || files.length === 0 || useChatStore.getState().importingHistory) {
      return
    }
    const error = addDraftFiles(sessionId, files)
    if (error) {
      showToast(error)
    }
  }
  const retryFile = useCallback(
    (id: string) => {
      if (!useChatStore.getState().importingHistory) {
        retryDraftAttachment(sessionId, id)
      }
    },
    [sessionId]
  )
  const removeFile = useCallback(
    (id: string) => {
      if (!useChatStore.getState().importingHistory) {
        removeDraftAttachment(sessionId, id)
      }
    },
    [sessionId]
  )
  const dragging = useFileDrop(acceptFiles)

  /** 转写结果插入到光标处，并把光标移到插入内容之后 */
  const voice = useVoiceInput((transcript) => {
    const textarea = textareaRef.current
    const current = getDraft(sessionId).text
    const start = textarea?.selectionStart ?? current.length
    const end = textarea?.selectionEnd ?? current.length
    setText(current.slice(0, start) + transcript + current.slice(end))
    requestAnimationFrame(() => {
      textarea?.focus({ preventScroll: true })
      textarea?.setSelectionRange(start + transcript.length, start + transcript.length)
    })
  })

  const cancelVoice = voice.cancel
  useEffect(
    () =>
      useChatStore.subscribe((state, previous) => {
        if (state.importingHistory && !previous.importingHistory) {
          cancelVoice()
        }
      }),
    [cancelVoice]
  )

  const canSend =
    !importingHistory && !streaming && !busy && voice.status === 'idle' && draftReady

  const send = () => {
    if (
      useChatStore.getState().importingHistory ||
      voice.status !== 'idle' ||
      !prepareDraftMessage(getDraft(sessionId), useUploads.getState().tasks)
    ) {
      return
    }
    if (onSend) {
      onSend()
      return
    }
    // 文本与上传完成态由提交动作读取最新快照，不使用上一次渲染的草稿。
    if (!sendMessage(sessionId)) {
      return
    }
    stopReadAloud()
    if (isMobile) {
      textareaRef.current?.blur()
    } else {
      textareaRef.current?.focus()
    }
  }

  const toggleVoice = () => {
    if (inert || (voice.status === 'idle' && useChatStore.getState().importingHistory)) {
      return
    }
    void voice.toggle()
  }

  const stop = () => {
    if (sessionId) {
      stopReadAloud()
      stopReply(sessionId)
    }
  }

  return {
    inert,
    text,
    setText,
    attachments,
    contexts,
    importingHistory,
    isMobile,
    recording: voice.status === 'recording',
    canSend,
    thinking,
    search,
    streaming,
    voice,
    fileInputRef,
    textareaRef,
    acceptFiles,
    retryFile,
    removeFile,
    dragging,
    send,
    toggleVoice,
    stop,
  }
}
