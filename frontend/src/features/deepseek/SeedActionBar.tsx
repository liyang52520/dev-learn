import clsx from 'clsx'
import { copyText } from '@/shared/lib/clipboard'
import { IconButton } from '../chat/components/base/IconButton'
import { showToast } from '../chat/components/base/toastState'
import { ANSWER_ICONS, ANSWER_TIPS, AnswerIcon } from './answerIcons'
import styles from './learning.module.css'

/**
 * 假历史回答下方的官方操作栏：六个图标与官方一致。
 * 只有「复制」真的能用（否则点一下毫无反应就是破绽），其余保持无动作。
 */
export const SeedActionBar = ({ text }: { text?: string }) => (
  <div className={clsx(styles.actions, styles.seedActions)}>
    {ANSWER_ICONS.map((_, index) => (
      <IconButton
        key={ANSWER_TIPS[index]}
        icon={<AnswerIcon index={index} />}
        tooltip={ANSWER_TIPS[index]}
        tooltipPlacement="bottom"
        aria-label={ANSWER_TIPS[index]}
        onClick={
          index === 0 && text
            ? () => {
                void copyText(text).then((ok) => showToast({ key: ok ? 'copied' : 'copyFailed' }))
              }
            : undefined
        }
      />
    ))}
  </div>
)
