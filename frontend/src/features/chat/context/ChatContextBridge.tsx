import { usePageSelection } from './usePageSelection'
import styles from './ChatContextBridge.module.css'

const Spark = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M8 1.8l1.3 3.5 3.5 1.3-3.5 1.3L8 11.4 6.7 7.9 3.2 6.6l3.5-1.3L8 1.8Z"
      fill="currentColor"
    />
    <path d="M12.6 10.6l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z" fill="currentColor" />
  </svg>
)

/**
 * 页面内容选区与图片上的「问 AI」入口。
 * 只捕获正文区域；输入框、按钮和对话窗内部的选区保持原生行为。
 * conversation 模式用于对话页本身：只捕获消息正文，点击后直接跳转对话而不是打开悬浮窗。
 */
export const ChatContextBridge = ({
  scopeKey,
  resetKey,
  conversation = false,
  scopeKeyForMessage,
}: {
  scopeKey?: string
  /** 换页时传入新的 key；无路由环境可省略 */
  resetKey?: string
  conversation?: boolean
  /** 对话内划词：按选中的消息解析归属；返回空表示这条消息不能问 AI */
  scopeKeyForMessage?: (messageId: string) => string | undefined
} = {}) => {
  const { textAction, imageAction, askText, askImage } = usePageSelection({
    scopeKey,
    resetKey,
    conversation,
    scopeKeyForMessage,
  })

  return (
    <>
      {textAction ? (
        <div
          className={styles.toolbar}
          style={{ top: textAction.top, left: textAction.left }}
          onPointerDown={(event) => event.preventDefault()}
        >
          <button type="button" className={styles.ask} onClick={askText}>
            <Spark />
            {textAction.images.length > 0
              ? `问 AI · 含 ${textAction.images.length} 张图`
              : '问 AI'}
          </button>
        </div>
      ) : null}
      {imageAction ? (
        <button
          type="button"
          className={styles.imageAsk}
          data-chat-ask
          style={{ top: imageAction.top, left: imageAction.left }}
          onPointerDown={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void askImage()
          }}
        >
          <Spark />
          问 AI
        </button>
      ) : null}
    </>
  )
}
