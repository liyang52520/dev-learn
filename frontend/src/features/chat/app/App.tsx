import { useEffect, useState } from 'react'
import { useTranslate } from '../i18n/index'
import { useSettings } from '../services/settings'
import { useChatSessionRoute } from './route'
import { useIsMobile, useMobileViewport, usePreventPageScroll } from './viewport'
import { useDocumentTitle } from '@/shared/hooks'
import {
  bindChatPersistence,
  initChat,
  retrySaveSessions,
  selectSession,
  useChatStore,
} from '../services/chat/store'
import { closeSearchPanel } from '../components/search/searchPanelState'
import { SessionView } from '../components/session/SessionView'
import { MobileHeader } from '../components/session/MobileHeader'
import { Welcome } from '../components/session/Welcome'
import { Toast } from '../components/base/Toast'
import { showToast } from '../components/base/toastState'
import { onUploadNotice } from '../services/attachments'
import { Button } from '../components/base/Button'
import { stopReadAloud } from '../services/speech/readAloud'
import { ChatFrame } from '../components/frame/ChatFrame'
import { closeMobileSider } from '../components/sider/mobileSiderState'
import { SessionSearchDialog } from '../components/sider/SessionSearchDialog'
import styles from './App.module.css'

export const App = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const locale = useSettings((state) => state.locale)
  // 移动端侧边栏以独立抽屉管理开合状态
  const siderCollapsed = useSettings((state) => state.siderCollapsed) && !isMobile
  const ready = useChatStore((state) => state.ready)
  const initError = useChatStore((state) => state.initError)
  const saveError = useChatStore((state) => Object.values(state.sessionSaveErrors).some(Boolean))
  const importingHistory = useChatStore((state) => state.importingHistory)
  const session = useChatStore((state) =>
    state.activeId !== null && Object.hasOwn(state.sessionCache, state.activeId)
      ? state.sessionCache[state.activeId]
      : undefined
  )
  const sessionLoadError = useChatStore((state) =>
    state.activeId === null ? false : state.sessionLoadErrors[state.activeId] === true
  )
  const frameRef = useMobileViewport(isMobile)
  const streaming = useChatStore((state) =>
    state.activeId === null ? false : Object.hasOwn(state.streaming, state.activeId)
  )
  const activeId = useChatStore((state) => state.activeId)
  const summaryTitle = useChatStore((state) =>
    state.activeId === null
      ? undefined
      : state.sessions.find((item) => item.id === state.activeId)?.title
  )
  const [sessionSearchOpen, setSessionSearchOpen] = useState(false)

  // 地址 ↔ 会话：/chat 是新建对话，/chat/<id> 是打开某段会话
  useChatSessionRoute()

  // 标签页跟随当前会话：加载详情时先用列表里的标题，重命名或自动命名后同步更新
  useDocumentTitle(
    activeId === null ? 'AI 对话' : (session?.title || summaryTitle || t('untitledChat'))
  )

  usePreventPageScroll(isMobile)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  // 文件数、存储空间达到上限时，附件上只显示「上传失败」，原因用 toast 说明
  useEffect(() => onUploadNotice(showToast), [])
  useEffect(bindChatPersistence, [])

  // 搜索结果面板只属于当前会话
  useEffect(closeSearchPanel, [activeId])
  // 切换会话时停止朗读
  useEffect(stopReadAloud, [activeId])
  // 移动端选中会话、切换布局后收起抽屉
  useEffect(closeMobileSider, [activeId, isMobile])

  // /chat 下的 ⌘K / Ctrl+K 用于会话搜索；顶栏在聊天路由不再抢占该组合键
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
        return
      }
      event.preventDefault()
      setSessionSearchOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    void initChat()
  }, [])

  return (
    <>
      <ChatFrame
        frameRef={frameRef}
        isMobile={isMobile}
        collapsed={siderCollapsed}
        onSearch={() => setSessionSearchOpen(true)}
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
