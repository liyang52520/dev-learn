import { ChatContextBridge } from './context/ChatContextBridge'
import { ChatDock } from './dock/ChatDock'

/** 博客/学习/复习页共用的对话浮层：划词入口 + 悬浮窗。 */
export const ChatOverlay = () => (
  <>
    <ChatContextBridge />
    <ChatDock />
  </>
)
