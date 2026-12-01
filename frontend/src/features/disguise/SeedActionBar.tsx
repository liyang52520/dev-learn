import clsx from 'clsx'
import { IconButton } from '../chat/components/base/IconButton'
import { ANSWER_ICONS, ANSWER_TIPS, AnswerIcon } from './answerIcons'
import styles from './learning.module.css'

/** 假历史回答下方的官方操作栏：只保留图标和悬停提示，不绑定任何动作。 */
export const SeedActionBar = () => (
  <div className={clsx(styles.actions, styles.seedActions)}>
    {ANSWER_ICONS.map((_, index) => (
      <IconButton
        key={ANSWER_TIPS[index]}
        icon={<AnswerIcon index={index} />}
        tooltip={ANSWER_TIPS[index]}
        tooltipPlacement="bottom"
        aria-label={ANSWER_TIPS[index]}
      />
    ))}
  </div>
)
