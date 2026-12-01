import clsx from 'clsx'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { ChatSurface } from '../ChatSurface'
import { IconCloseOutline16, IconNewChatOutline20 } from '../components/base/icons'
import { Toast } from '../components/base/Toast'
import { showToast } from '../components/base/toastState'
import { closeSearchPanel } from '../components/search/searchPanelState'
import { SearchPanel } from '../components/search/SearchPanel'
import { SessionView } from '../components/session/SessionView'
import { Welcome } from '../components/session/Welcome'
import { useIsMobile } from '../app/viewport'
import { onUploadNotice } from '../services/attachments'
import { clearDraft } from '../services/chat/drafts'
import { stopReadAloud } from '../services/speech/readAloud'
import {
  bindChatPersistence,
  initChat,
  newChat,
  selectSession,
  useChatStore,
} from '../services/chat/store'
import { useDock } from './dockState'
import styles from './ChatDock.module.css'

const RECT_KEY = 'chat:dock-rect'
const MIN_WIDTH = 340
const MIN_HEIGHT = 420

type Rect = { x: number; y: number; w: number; h: number }

const defaultRect = (): Rect => {
  const w = Math.min(420, window.innerWidth - 32)
  const h = Math.min(660, window.innerHeight - 120)
  return { x: window.innerWidth - w - 24, y: window.innerHeight - h - 24, w, h }
}

const loadRect = (): Rect => {
  const fallback = defaultRect()
  try {
    const stored = JSON.parse(localStorage.getItem(RECT_KEY) ?? 'null') as Partial<Rect> | null
    if (!stored || typeof stored.x !== 'number' || typeof stored.y !== 'number') {
      return fallback
    }
    const w = Math.max(MIN_WIDTH, Math.min(Number(stored.w) || fallback.w, window.innerWidth - 16))
    const h = Math.max(
      MIN_HEIGHT,
      Math.min(Number(stored.h) || fallback.h, window.innerHeight - 16)
    )
    return {
      w,
      h,
      x: Math.max(8, Math.min(Number(stored.x), window.innerWidth - w - 8)),
      y: Math.max(8, Math.min(Number(stored.y), window.innerHeight - h - 8)),
    }
  } catch {
    return fallback
  }
}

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

const SparkIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 3.5l1.9 5.1L19 10.5l-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9L12 3.5Z"
      fill="currentColor"
    />
    <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" fill="currentColor" />
  </svg>
)

/** `defaultVisible` 控制是否默认常驻右下角按钮；用过划词/追问后即使未开启也会显示。 */
export const ChatDock = ({
  defaultVisible = false,
  scopeKey,
}: {
  defaultVisible?: boolean
  /** 同一路由内换了内容（如复习页换题）时传新值，按换页处理悬浮窗与按钮。 */
  scopeKey?: string
}) => {
  const location = useLocation()
  const navigate = useNavigate()
  const isMobile = useIsMobile()
  const open = useDock((state) => state.open)
  const activated = useDock((state) => state.activated)
  const openDock = useDock((state) => state.openDock)
  const closeDock = useDock((state) => state.closeDock)
  const [rect, setRect] = useState<Rect | null>(null)
  const rectRef = useRef<Rect | null>(null)
  const dragRef = useRef<{ mode: 'move' | 'resize'; startX: number; startY: number; rect: Rect } | null>(null)
  const [dragging, setDragging] = useState(false)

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
    const next = loadRect()
    rectRef.current = next
    setRect(next)
  }, [])

  useEffect(() => {
    if (!open) {
      return
    }
    void initChat()
  }, [open])

  useEffect(() => {
    if (activeId) {
      localStorage.setItem('chat:last-active', activeId)
    }
  }, [activeId])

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
    useDock.getState().resetActivation()
    clearDraft(useChatStore.getState().activeId)
  }, [pageScope])

  const finishDrag = useCallback(() => {
    setDragging(false)
    dragRef.current = null
    if (rectRef.current) {
      localStorage.setItem(RECT_KEY, JSON.stringify(rectRef.current))
    }
  }, [])

  useEffect(() => {
    if (!dragging) {
      return
    }
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag) {
        return
      }
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      let next: Rect
      if (drag.mode === 'move') {
        next = {
          ...drag.rect,
          x: Math.max(8, Math.min(drag.rect.x + dx, window.innerWidth - drag.rect.w - 8)),
          y: Math.max(8, Math.min(drag.rect.y + dy, window.innerHeight - drag.rect.h - 8)),
        }
      } else {
        const w = Math.max(MIN_WIDTH, Math.min(drag.rect.w - dx, window.innerWidth - drag.rect.x - 8))
        const h = Math.max(MIN_HEIGHT, Math.min(drag.rect.h - dy, window.innerHeight - drag.rect.y - 8))
        next = {
          x: drag.rect.x + drag.rect.w - w,
          y: drag.rect.y + drag.rect.h - h,
          w,
          h,
        }
      }
      rectRef.current = next
      setRect(next)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', finishDrag)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
    }
  }, [dragging, finishDrag])

  const startDrag = (mode: 'move' | 'resize', event: ReactPointerEvent<HTMLElement>) => {
    if (isMobile || !rect) {
      return
    }
    event.preventDefault()
    dragRef.current = { mode, startX: event.clientX, startY: event.clientY, rect }
    setDragging(true)
  }

  const openManually = async () => {
    openDock()
    const chat = useChatStore.getState()
    if (chat.activeId !== null) {
      return
    }
    await initChat()
    const last = localStorage.getItem('chat:last-active')
    if (last && useChatStore.getState().sessions.some((item) => item.id === last)) {
      selectSession(last)
    }
  }

  const expand = () => {
    closeDock()
    navigate('/chat')
  }

  if (location.pathname.startsWith('/chat')) {
    return null
  }

  if (!open) {
    if (!defaultVisible && !activated) {
      return null
    }
    return (
      <button
        className={styles.launcher}
        type="button"
        onClick={() => void openManually()}
        aria-label="打开 AI 对话"
      >
        <SparkIcon />
      </button>
    )
  }

  if (!rect) {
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
