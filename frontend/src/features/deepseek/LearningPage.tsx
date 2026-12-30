import { useCallback, useEffect, useState } from 'react'

import { ChatSurface } from '../chat/ChatSurface'
import { useIsMobile, useMobileViewport, usePreventPageScroll } from '../chat/app/viewport'
import { ChatContextBridge } from '../chat/context/ChatContextBridge'
import { ChatFrame } from '../chat/components/frame/ChatFrame'
import { SessionSearchDialog } from '../chat/components/sider/SessionSearchDialog'
import { SessionView } from '../chat/components/session/SessionView'
import { Welcome } from '../chat/components/session/Welcome'
import { Toast } from '../chat/components/base/Toast'
import { useSettings } from '../chat/services/settings'
import { ensureLearningSession, initChat } from '../chat/services/chat/store'
import { useChatBoot, useChatGlobalEffects } from '../chat/services/chat/useChatBoot'
import type { AssistantMessage } from '../chat/services/chat/types'
import { LearningExtras } from './LearningExtras'
import { useDeepseekSessionRoute } from './sessionRoute'
import { attachCard, editUrl, learningQuestionScope, submitLearning, useLearningUi } from './learning'
import { SeedActionBar } from './SeedActionBar'
import { createLearningSeed } from './seed'
import styles from './page.module.css'

/**
 * 伪装页专用加载文案：措辞按官方风格单独维护，**不要合并进 `i18n`**。
 * 官方站点说「会话」不说「对话」，改成 `t('sessionLoading')` 会让伪装露出破绽。
 */
const LOADING_TEXT: Record<string, string> = {
  list: '正在加载会话…',
  listError: '会话列表加载失败',
  detail: '会话加载中…',
  detailError: '会话加载失败',
}

/** 伪装学习页：复用聊天组件与样式，只在学习会话里换成抽题、答题、评分。 */
export default function LearningPage() {
  const isMobile = useIsMobile()
  const { ready, initError, activeId, session, streaming: chatStreaming, sessionLoadError } =
    useChatBoot()
  const siderCollapsed = useSettings((state) => state.siderCollapsed) && !isMobile
  const typing = useLearningUi((state) => state.typing)
  const frameRef = useMobileViewport(isMobile)
  const [searchOpen, setSearchOpen] = useState(false)
  const openSearch = useCallback(() => setSearchOpen(true), [])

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
  useDeepseekSessionRoute()
  useChatGlobalEffects(activeId, isMobile, { onSearchShortcut: openSearch })

  const learning = session?.kind === 'learning'
  const sessionId = learning ? session.id : null
  const renderExtra = useCallback(
    (message: AssistantMessage) => {
      if (message.learning && sessionId) {
        return <LearningExtras sessionId={sessionId} message={message} />
      }
      if (!message.seed) {
        return null
      }
      // 假历史回答的「复制」要给出和真实回答一样的结果：把正文块拼回去，去掉引用角标占位
      const text = message.blocks
        .flatMap((block) => (block.type === 'text' ? [block.text] : []))
        .join('')
        .trim()
      return <SeedActionBar text={text} />
    },
    [sessionId]
  )

  return (
    <ChatSurface className={styles.page}>
      <ChatFrame
        frameRef={frameRef}
        isMobile={isMobile}
        collapsed={siderCollapsed}
        official
        onSearch={openSearch}
      >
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
            onEditQuestion={
              learning ? (qid) => window.open(editUrl(qid), '_blank', 'noopener') : undefined
            }
            busy={typing}
          />
        ) : (
          <Welcome mark="brand" />
        )}
      </ChatFrame>
      {/* 学习会话正文划词追问：不开悬浮窗，直接切到归属本页的历史对话或新建对话 */}
      {learning ? (
        <ChatContextBridge conversation scopeKeyForMessage={learningQuestionScope} />
      ) : null}
      <Toast />
      <SessionSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </ChatSurface>
  )
}
