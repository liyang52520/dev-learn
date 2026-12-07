import { useIsMobile } from '../../app/viewport'
import { useTranslate } from '../../i18n/index'
import { ChatInput } from '../chatInput/ChatInput'
import { MobileHeader } from './MobileHeader'
import logoUrl from './welcome-logo.png'
import styles from './Welcome.module.css'

/** 新对话：问候语 + 输入框。桌面端居中；移动端输入框吸底 */
export const Welcome = ({
  compact = false,
  showLogo = false,
}: {
  compact?: boolean
  /** 全页对话的空态才放站点标记：伪装学习页要像官方页面，悬浮窗又太窄 */
  showLogo?: boolean
}) => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  return (
    <div className={styles.container}>
      {isMobile && !compact ? <MobileHeader /> : null}
      <div className={styles.welcome}>
        <div className={styles.hero}>
          {showLogo ? (
            // 与站点标记同源，但不垫深色圆角底：插画直接浮在页面背景上
            <img
              className={styles.logo}
              src={logoUrl}
              alt=""
              width={256}
              height={233}
              decoding="async"
            />
          ) : null}
          <div className={styles.greeting}>{t('welcomeMessageChat250808')}</div>
        </div>
        <ChatInput sessionId={null} />
        {isMobile ? <div className={styles.caveat}>{t('contentCaveat')}</div> : null}
      </div>
    </div>
  )
}
