import clsx from 'clsx'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { ChatSurface } from '../ChatSurface'
import { IconCloseOutline16, IconNewChatOutline20 } from '../components/base/icons'
import { Toast } from '../components/base/Toast'
import { showToast } from '../components/base/toastState'
import { closeSearchPanel } from '../components/search/searchPanelState'
import { SearchPanel } from '../components/search/SearchPanel'
import { SessionView } from '../components/session/SessionView'
import { Welcome } from '../components/session/Welcome'
import { onUploadNotice } from '../services/attachments'
import { clearDraft } from '../services/chat/drafts'
import { sessionPath } from '../services/chat/sessionRoute'
import { stopReadAloud } from '../services/speech/readAloud'
import {
  bindChatPersistence,
  initChat,
  newChat,
  selectSession,
  useChatStore,
} from '../services/chat/store'
import { useDock } from './dockState'
import { useDockRect } from './useDockRect'
import styles from './ChatDock.module.css'

const ExpandIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M6 3H3v3M10 13h3v-3M13 6V3h-3M3 10v3h3"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/** 页面内的对话浮层：由划词、图片或「追问 AI」打开，没有常驻入口。 */
export const ChatDock = ({
  scopeKey,
}: {
  /** 同一路由内换了内容（如复习页换题）时传新值，按换页处理悬浮窗。 */
  scopeKey?: string
}) => {
  const location = useLocation()
  const navigate = useNavigate()
  const open = useDock((state) => state.open)
  const closeDock = useDock((state) => state.closeDock)
  const { rect, dragging, isMobile, startDrag } = useDockRect()

  const ready = useChatStore((state) => state.ready)
  const initError = useChatStore((state) => state.initError)
  const activeId = useChatStore((state) => state.activeId)
  const session = useChatStore((state) =>
    state.activeId !== null && Object.hasOwn(state.sessionCache, state.activeId)
      ? state.sessionCache[state.activeId]
      : undefined
  )
  const streaming = useChatStore((state) =>
    state.activeId === null ? false : Object.hasOwn(state.streaming, state.activeId)
  )
  const sessionLoadError = useChatStore((state) =>
    state.activeId === null ? false : state.sessionLoadErrors[state.activeId] === true
  )

  useEffect(() => {
    if (!open) {
      return
    }
    void initChat()
  }, [open])

  useEffect(bindChatPersistence, [])
  useEffect(() => onUploadNotice(showToast), [])
  useEffect(closeSearchPanel, [activeId])
  useEffect(stopReadAloud, [activeId])

  // 悬浮窗属于当前页面：换页（或同页换内容）时先关闭，再丢弃上一页未发送的文字、附件与引用，避免串页
  const pageScope = `${location.key}:${scopeKey ?? ''}`
  const lastScope = useRef(pageScope)
  useLayoutEffect(() => {
    if (lastScope.current === pageScope) {
      return
    }
    lastScope.current = pageScope
    useDock.getState().closeDock()
    clearDraft(useChatStore.getState().activeId)
  }, [pageScope])

  const expand = () => {
    closeDock()
    // 带着当前会话展开：直接去 /chat 会被当成新建对话，把正在聊的内容留在原地址
    void navigate(sessionPath('/chat', useChatStore.getState().activeId))
  }

  if (location.pathname.startsWith('/chat')) {
    return null
  }

  if (!open || !rect) {
    return null
  }

  return (
    <ChatSurface
      className={clsx(styles.surface, isMobile && styles.mobile, dragging && styles.dragging)}
      style={isMobile ? undefined : { left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
    >
      <div className={styles.panel}>
        <header className={styles.header} onPointerDown={(event) => startDrag('move', event)}>
          <span className={styles.title}>{session?.title || 'AI 对话'}</span>
          <div className={styles.actions} onPointerDown={(event) => event.stopPropagation()}>
            <button type="button" className={styles.action} onClick={() => newChat()} title="新对话">
              <IconNewChatOutline20 />
            </button>
            <button type="button" className={styles.action} onClick={expand} title="展开全页">
              <ExpandIcon />
            </button>
            <button type="button" className={styles.action} onClick={closeDock} title="关闭">
              <IconCloseOutline16 />
            </button>
          </div>
        </header>
        <div className={styles.body}>
          {!ready || (activeId !== null && !session) ? (
            <div className={styles.state}>
              {!ready && initError
                ? '会话列表加载失败'
                : activeId !== null && sessionLoadError
                  ? '会话加载失败'
                  : '正在加载…'}
              {(!ready && initError) || (activeId !== null && sessionLoadError) ? (
                <button
                  type="button"
                  className={styles.retry}
                  onClick={() => {
                    if (!ready) {
                      void initChat()
                    } else if (activeId !== null) {
                      selectSession(activeId)
                    }
                  }}
                >
                  重试
                </button>
              ) : null}
            </div>
          ) : session ? (
            <SessionView session={session} streaming={streaming} siderCollapsed compact />
          ) : (
            <Welcome compact />
          )}
        </div>
      </div>
      <SearchPanel overlay />
      <Toast />
      {!isMobile ? (
        <span
          className={styles.resize}
          onPointerDown={(event) => startDrag('resize', event)}
          aria-hidden="true"
        />
      ) : null}
    </ChatSurface>
  )
}
