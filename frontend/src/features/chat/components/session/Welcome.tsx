import clsx from 'clsx'

import { useIsMobile } from '../../app/viewport'
import { useGreeting } from '../../i18n/greeting'
import { useTranslate } from '../../i18n/index'
import { DeepSeekMark } from '../base/icons'
import { ChatInput } from '../chatInput/ChatInput'
import { MobileHeader } from './MobileHeader'
import logoUrl from './welcome-logo.png'
import styles from './Welcome.module.css'

/** 问候语左侧的站点标记：`artwork` 是站点插画，`brand` 是官方鲸鱼图标。 */
export type WelcomeMark = 'artwork' | 'brand'

/** 新对话：标记 + 问候语 + 输入框。桌面端居中；移动端输入框吸底 */
export const Welcome = ({
  compact = false,
  mark,
}: {
  compact?: boolean
  /** 不传则只有问候语：伪装学习页要像官方页面，悬浮窗又太窄 */
  mark?: WelcomeMark
}) => {
  const t = useTranslate()
  const greeting = useGreeting()
  const isMobile = useIsMobile()
  return (
    <div className={styles.container}>
      {isMobile && !compact ? <MobileHeader /> : null}
      <div className={styles.welcome}>
        <div className={styles.hero}>
          {mark === 'artwork' ? (
            // 与站点标记同源，但不垫深色圆角底：插画直接浮在页面背景上
            <img
              className={clsx(styles.mark, styles.artwork)}
              src={logoUrl}
              alt=""
              width={256}
              height={233}
              decoding="async"
            />
          ) : null}
          {mark === 'brand' ? (
            <DeepSeekMark className={clsx(styles.mark, styles.brand)} />
          ) : null}
          <div className={styles.greeting}>{greeting}</div>
        </div>
        <ChatInput sessionId={null} />
        {isMobile ? <div className={styles.caveat}>{t('contentCaveat')}</div> : null}
      </div>
    </div>
  )
}
