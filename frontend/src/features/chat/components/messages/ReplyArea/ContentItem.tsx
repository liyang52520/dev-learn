import clsx from 'clsx'
import type { ReactNode } from 'react'
import styles from '../ReplyArea.module.css'

/** 思考或过程性文字：左侧圆点 + 竖线，小号 markdown */
export const ContentItem = ({
  children,
  active,
  isLast,
}: {
  children: ReactNode
  active: boolean
  isLast: boolean
}) => (
  <div className={clsx(styles.content, 'ds-think-content', isLast && styles.lastItem)}>
    <span className={styles.dot}>
      <span className={clsx(styles.dotInner, !active && styles.inactive)} />
    </span>
    {children}
  </div>
)
