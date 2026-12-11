import { useCallback, useEffect, useState } from 'react'

import { useTranslate } from '../i18n/index'
import { useSettings } from '../services/settings'
import { useChatSessionRoute } from './route'
import { useIsMobile, useMobileViewport, usePreventPageScroll } from './viewport'
import { useDocumentTitle } from '@/shared/hooks'
import { initChat, retrySaveSessions, selectSession } from '../services/chat/store'
import { useChatBoot, useChatGlobalEffects } from '../services/chat/useChatBoot'
import { SessionView } from '../components/session/SessionView'
import { MobileHeader } from '../components/session/MobileHeader'
import { Welcome } from '../components/session/Welcome'
import { Toast } from '../components/base/Toast'
import { Button } from '../components/base/Button'
import { ChatFrame } from '../components/frame/ChatFrame'
import { SessionSearchDialog } from '../components/sider/SessionSearchDialog'
import styles from './App.module.css'

export const App = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const locale = useSettings((state) => state.locale)
  // 移动端侧边栏以独立抽屉管理开合状态
  const siderCollapsed = useSettings((state) => state.siderCollapsed) && !isMobile
  const { ready, initError, activeId, session, streaming, sessionLoadError, saveError, importingHistory, summaryTitle } =
    useChatBoot()
  const frameRef = useMobileViewport(isMobile)
  const [sessionSearchOpen, setSessionSearchOpen] = useState(false)
  const openSearch = useCallback(() => setSessionSearchOpen(true), [])

  // 地址 ↔ 会话：/chat 是新建对话，/chat/<id> 是打开某段会话
  useChatSessionRoute()

  // 标签页跟随当前会话：加载详情时先用列表里的标题，重命名或自动命名后同步更新
  useDocumentTitle(
    activeId === null ? 'AI 对话' : (session?.title || summaryTitle || t('untitledChat'))
  )

  usePreventPageScroll(isMobile)
  useChatGlobalEffects(activeId, isMobile, { onSearchShortcut: openSearch })

  // 会话列表的首次读取必须由入口自己发起：没有它 `ready` 永远是 false，页面就停在加载态。
  // 伪装页与悬浮窗各自也在入口里调，别把这一行挪进 `useChatBoot` 之类的共享层。
  useEffect(() => void initChat(), [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <>
      <ChatFrame
        frameRef={frameRef}
        isMobile={isMobile}
        collapsed={siderCollapsed}
        onSearch={openSearch}
        notice={
          saveError ? (
            <div className={styles.saveError} role="alert">
              <span>{t('sessionSaveFailed')}</span>
              <Button
                variant="outlined"
                size="s"
                disabled={importingHistory}
                onClick={retrySaveSessions}
              >
                {t('retry')}
              </Button>
            </div>
          ) : null
        }
      >
        {!ready || (activeId !== null && !session) ? (
          <div className={styles.loadingView}>
            {isMobile ? <MobileHeader /> : null}
            <div className={styles.loadingState} role="status" aria-live="polite">
              <span>
                {(!ready ? initError : sessionLoadError)
                  ? t(!ready ? 'sessionListLoadFailed' : 'sessionLoadFailed')
                  : t('sessionLoading')}
              </span>
              {(!ready ? initError : sessionLoadError) ? (
                <Button
                  variant="outlined"
                  size="m"
                  onClick={() => {
                    if (!ready) {
                      void initChat()
                    } else if (activeId !== null) {
                      selectSession(activeId)
                    }
                  }}
                >
                  {t('retry')}
                </Button>
              ) : null}
            </div>
          </div>
        ) : session ? (
          <SessionView
            session={session}
            streaming={streaming}
            siderCollapsed={siderCollapsed}
            quickNav
          />
        ) : (
          <Welcome mark="artwork" />
        )}
      </ChatFrame>
      <Toast />
      <SessionSearchDialog
        open={sessionSearchOpen}
        onClose={() => setSessionSearchOpen(false)}
      />
    </>
  )
}
