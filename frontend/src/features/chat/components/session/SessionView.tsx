import clsx from 'clsx'
import { useIsMobile } from '../../app/viewport'
import { useTranslate } from '../../i18n/index'
import type { Session } from '../../services/chat/types'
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
}: {
  session: Session
  streaming: boolean
  siderCollapsed: boolean
  compact?: boolean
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
        footer={
          <div className={styles.inputContainer}>
            <ChatInput sessionId={session.id} />
            <div className={styles.caveat}>{t('contentCaveat')}</div>
          </div>
        }
      />
    </div>
  )
}
