import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation } from 'react-router-dom'

import { fetchMe } from '@/features/admin/api'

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
  // 与 AdminGuard 共用登录态缓存；后台开关只决定右下角按钮是否默认常驻
  const { data } = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: fetchMe,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })

  return (
    <>
      <ChatContextBridge scopeKey={scopeKey} resetKey={location.key} />
      <ChatDock defaultVisible={data?.aiButtonVisible === true} scopeKey={scopeKey} />
    </>
  )
}
