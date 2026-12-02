import clsx from 'clsx'
import { memo } from 'react'
import { setSearch, setThinking } from '../../services/settings'
import { ACCEPT } from '../../services/attachments'
import { DragMask } from './DragMask'
import { ChatInputBody } from './ChatInputBody'
import { ChatInputFooter } from './ChatInputFooter'
import { useChatInputState } from './useChatInputState'
import styles from './ChatInput.module.css'

type ChatInputProps = {
  sessionId: string | null
  /** 伪装学习页：附件按钮改为抽题，发送改为提交学习答案 */
  onAttach?: () => void
  onSend?: () => void
  /** 学习答案输出中：发送按钮保持禁用，但不显示停止按钮 */
  busy?: boolean
}

/** 输入框：自适应高度的文本框 + 文件 + 深度思考与智能搜索开关 + 语音输入 + 发送 / 停止 */
export const ChatInput = memo(function ChatInput(props: ChatInputProps) {
  const { sessionId } = props
  return <Input key={sessionId === null ? 'new' : `session:${sessionId}`} {...props} />
})

const Input = (props: ChatInputProps) => {
  const { sessionId, onAttach } = props
  const state = useChatInputState(props)
  const {
    text,
    setText,
    contexts,
    attachments,
    importingHistory,
    isMobile,
    recording,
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
  } = state

  return (
    <div
      className={clsx(styles.wrapper, sessionId === null ? styles.home : styles.session)}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          textareaRef.current?.focus({ preventScroll: true })
        }
      }}
    >
      <ChatInputBody
        sessionId={sessionId}
        text={text}
        onChange={setText}
        textareaRef={textareaRef}
        recording={recording}
        isMobile={isMobile}
        importingHistory={importingHistory}
        contexts={contexts}
        attachments={attachments}
        onRetryFile={retryFile}
        onRemoveFile={removeFile}
        getAnalyser={voice.getAnalyser}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            send()
          }
        }}
        onPaste={(event) => {
          const files = Array.from(event.clipboardData.files)
          if (files.length > 0) {
            event.preventDefault()
            acceptFiles(files)
          }
        }}
      />
      <ChatInputFooter
        inert={state.inert}
        thinking={thinking}
        search={search}
        importingHistory={importingHistory}
        streaming={streaming}
        sessionId={sessionId}
        canSend={canSend}
        onToggleThinking={() => setThinking(!thinking)}
        onToggleSearch={() => setSearch(!search)}
        voice={voice}
        onToggleVoice={toggleVoice}
        onAttachClick={() => (onAttach ? onAttach() : fileInputRef.current?.click())}
        fileInputRef={fileInputRef}
        accept={ACCEPT}
        onFilesSelected={acceptFiles}
        onStop={stop}
        onSend={send}
      />
      {dragging ? <DragMask /> : null}
    </div>
  )
}
