import { useCallback, useEffect, useState } from 'react'

import { ChatSurface } from '../chat/ChatSurface'
import { useIsMobile, useMobileViewport, usePreventPageScroll } from '../chat/app/viewport'
import { ChatContextBridge } from '../chat/context/ChatContextBridge'
import { CollapsedSider } from '../chat/components/sider/CollapsedSider'
import { closeMobileSider } from '../chat/components/sider/mobileSiderState'
import { MobileSider, Sider } from '../chat/components/sider/Sider'
import { SessionSearchDialog } from '../chat/components/sider/SessionSearchDialog'
import { SearchPanel } from '../chat/components/search/SearchPanel'
import { closeSearchPanel } from '../chat/components/search/searchPanelState'
import { SessionView } from '../chat/components/session/SessionView'
import { Welcome } from '../chat/components/session/Welcome'
import { Toast } from '../chat/components/base/Toast'
import { showToast } from '../chat/components/base/toastState'
import { onUploadNotice } from '../chat/services/attachments'
import { useSettings } from '../chat/services/settings'
import { stopReadAloud } from '../chat/services/speech/readAloud'
import {
  bindChatPersistence,
  ensureLearningSession,
  initChat,
  useChatStore,
} from '../chat/services/chat/store'
import type { AssistantMessage } from '../chat/services/chat/types'
import { LearningExtras } from './LearningExtras'
import { attachCard, learningQuestionScope, submitLearning, useLearningUi } from './learning'
import { SeedActionBar } from './SeedActionBar'
import { createLearningSeed } from './seed'
import styles from './page.module.css'

const LOADING_TEXT: Record<string, string> = {
  list: '正在加载会话…',
  listError: '会话列表加载失败',
  detail: '会话加载中…',
  detailError: '会话加载失败',
}

/** 伪装学习页：复用聊天组件与样式，只在学习会话里换成抽题、答题、评分。 */
export default function LearningPage() {
  const isMobile = useIsMobile()
  const ready = useChatStore((state) => state.ready)
  const initError = useChatStore((state) => state.initError)
  const activeId = useChatStore((state) => state.activeId)
  const session = useChatStore((state) =>
    state.activeId !== null && Object.hasOwn(state.sessionCache, state.activeId)
      ? state.sessionCache[state.activeId]
      : undefined
  )
  const sessionLoadError = useChatStore((state) =>
    state.activeId === null ? false : state.sessionLoadErrors[state.activeId] === true
  )
  const siderCollapsed = useSettings((state) => state.siderCollapsed) && !isMobile
  const typing = useLearningUi((state) => state.typing)
  // 真实对话的生成状态在会话仓库里；学习会话才用逐字输出标记
  const chatStreaming = useChatStore((state) =>
    state.activeId === null ? false : Object.hasOwn(state.streaming, state.activeId)
  )
  const frameRef = useMobileViewport(isMobile)
  const [searchOpen, setSearchOpen] = useState(false)

  usePreventPageScroll(isMobile)

  useEffect(() => void initChat(), [])
  // 标签名跟随当前会话，与官方站点一致；没有会话时用官方默认标题
  useEffect(() => {
    document.title = session?.title ? `${session.title} - DeepSeek` : 'DeepSeek - 探索未至之境'
  }, [session?.title])
  useEffect(() => {
    if (ready) {
      ensureLearningSession(createLearningSeed)
    }
  }, [ready])
  useEffect(bindChatPersistence, [])
  useEffect(() => onUploadNotice(showToast), [])
  useEffect(closeSearchPanel, [activeId])
  useEffect(stopReadAloud, [activeId])
  useEffect(closeMobileSider, [activeId, isMobile])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
        return
      }
      event.preventDefault()
      setSearchOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const learning = session?.kind === 'learning'
  const sessionId = learning ? session.id : null
  const renderExtra = useCallback(
    (message: AssistantMessage) => {
      if (message.learning && sessionId) {
        return <LearningExtras sessionId={sessionId} message={message} />
      }
      return message.seed ? <SeedActionBar /> : null
    },
    [sessionId]
  )

  return (
    <ChatSurface className={styles.page}>
      <div ref={frameRef} className={styles.frame}>
        {isMobile ? (
          <MobileSider onSearch={() => setSearchOpen(true)} official />
        ) : siderCollapsed ? null : (
          <Sider onSearch={() => setSearchOpen(true)} official />
        )}
        <main className={styles.main}>
          <div className={styles.content}>
            {siderCollapsed ? <CollapsedSider /> : null}
            {!ready || (activeId !== null && !session) ? (
              <div className={styles.loadingState} role="status" aria-live="polite">
                {LOADING_TEXT[
                  !ready ? (initError ? 'listError' : 'list') : (
                    sessionLoadError ? 'detailError' : 'detail'
                  )
                ]}
              </div>
            ) : session ? (
              <SessionView
                session={session}
                streaming={learning ? typing : chatStreaming}
                siderCollapsed={siderCollapsed}
                learning={learning}
                quickNav
                renderExtra={learning ? renderExtra : undefined}
                onAttach={sessionId ? () => attachCard(sessionId) : undefined}
                onSend={sessionId ? () => submitLearning(sessionId) : undefined}
                busy={typing}
              />
            ) : (
              <Welcome />
            )}
          </div>
        </main>
        <SearchPanel />
      </div>
      {/* 学习会话正文划词追问：不开悬浮窗，直接切到归属本页的历史对话或新建对话 */}
      {learning ? (
        <ChatContextBridge conversation scopeKeyForMessage={learningQuestionScope} />
      ) : null}
      <Toast />
      <SessionSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </ChatSurface>
  )
}
