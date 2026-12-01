import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { ChatContextBridge } from './context/ChatContextBridge'
import { resetContextScope } from './context/contextActions'
import { ChatDock } from './dock/ChatDock'

/** 博客/学习/复习页共用的对话浮层：划词入口 + 悬浮窗。 */
export const ChatOverlay = ({ scopeKey }: { scopeKey?: string } = {}) => {
  const location = useLocation()
  // 换页或同页换题后，下一次问 AI 重新开一段对话
  useEffect(() => {
    resetContextScope()
  }, [location.key, scopeKey])

  return (
    <>
      <ChatContextBridge scopeKey={scopeKey} resetKey={location.key} />
      <ChatDock scopeKey={scopeKey} />
    </>
  )
}
