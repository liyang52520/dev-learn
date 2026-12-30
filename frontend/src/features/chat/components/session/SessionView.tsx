import clsx from 'clsx'
import type { ReactNode } from 'react'
import { useIsMobile } from '../../app/viewport'
import { useTranslate } from '../../i18n/index'
import type { AssistantMessage, Session } from '../../services/chat/types'
import { ChatInput } from '../chatInput/ChatInput'
import { MessageList } from '../messages/MessageList'
import { MobileHeader } from './MobileHeader'
import styles from './SessionView.module.css'

/** 会话页：标题栏（移动端为顶栏）+ 消息列表，输入框吸底 */
export const SessionView = ({
  session,
  streaming,
  siderCollapsed,
  compact = false,
  learning = false,
  quickNav = false,
  renderExtra,
  onAttach,
  onSend,
  onEditQuestion,
  busy,
}: {
  session: Session
  streaming: boolean
  siderCollapsed: boolean
  compact?: boolean
  /** 学习会话：输入框改为抽题与提交答案，回答下方渲染复习操作 */
  learning?: boolean
  /** 右侧提问快速跳转（伪装学习页开启） */
  quickNav?: boolean
  renderExtra?: (message: AssistantMessage) => ReactNode
  onAttach?: () => void
  onSend?: () => void
  /** 伪装页：学习提问的铅笔按钮打开题库后台 */
  onEditQuestion?: (qid: string) => void
  busy?: boolean
}) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const title = session.title || t('untitledChat')
  return (
    <div className={styles.view}>
      {!compact && (isMobile ? (
        <MobileHeader title={title} />
      ) : (
        <div className={styles.header}>
          <div className={clsx(styles.title, siderCollapsed && styles.withCollapsedSider)}>
            {title}
          </div>
        </div>
      ))}
      <MessageList
        session={session}
        streaming={streaming}
        learning={learning}
        quickNav={quickNav}
        renderExtra={renderExtra}
        onEditQuestion={onEditQuestion}
        footer={
          <div className={styles.inputContainer}>
            <ChatInput
              sessionId={session.id}
              onAttach={onAttach}
              onSend={onSend}
              busy={busy}
            />
            <div className={styles.caveat}>{t('contentCaveat')}</div>
          </div>
        }
      />
    </div>
  )
}
