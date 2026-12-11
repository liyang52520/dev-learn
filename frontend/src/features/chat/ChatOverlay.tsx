import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { ChatContextBridge } from './context/ChatContextBridge'
import { resetContextScope } from './context/contextActions'
import { useDock } from './dock/dockState'

/**
 * 悬浮窗按需加载：`ChatDock` 会带进整套对话 UI（消息列表、Markdown、输入框、
 * 搜索面板），首屏并不需要它。用户真正划词或点「问 AI」时才拉这份代码。
 *
 * 划词入口 `ChatContextBridge` 必须常驻——它要监听选区才能知道什么时候该打开悬浮窗。
 */
const ChatDock = lazy(() =>
  import('./dock/ChatDock').then((module) => ({ default: module.ChatDock })),
)

/** 博客/学习/复习页共用的对话浮层：划词入口 + 悬浮窗。 */
export const ChatOverlay = ({ scopeKey }: { scopeKey?: string } = {}) => {
  const location = useLocation()
  const open = useDock((state) => state.open)
  // 换页或同页换题后，下一次问 AI 重新开一段对话
  useEffect(() => {
    resetContextScope()
  }, [location.key, scopeKey])

  // 打开过一次后保持挂载，与改造前的行为一致：悬浮窗的拖拽位置、正在进行的
  // 请求都留在内存里，关掉再打开不会重置。关闭时 `ChatDock` 自己返回 null。
  const [everOpened, setEverOpened] = useState(open)
  useEffect(() => {
    if (open) setEverOpened(true)
  }, [open])

  return (
    <>
      <ChatContextBridge scopeKey={scopeKey} resetKey={location.key} />
      {everOpened ? (
        <Suspense fallback={null}>
          <ChatDock scopeKey={scopeKey} />
        </Suspense>
      ) : null}
    </>
  )
}
