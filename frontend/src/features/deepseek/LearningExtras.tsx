import clsx from 'clsx'
import { IconButton } from '../chat/components/base/IconButton'
import { openSearchPanel, useSearchPanel } from '../chat/components/search/searchPanelState'
import type { AssistantMessage } from '../chat/services/chat/types'
import { LearningNotes } from './LearningNotes'
import { rateAnswer, undoRating } from './learning'
import { shareLearningAnswer } from './learningShare'
import { AnswerIcon } from './answerIcons'
import { siteAt, SiteBadge } from './fakeSites'
import styles from './learning.module.css'

const RATE_LABELS = ['忘记', '模糊', '记得', '简单']

/** 学习回答正文下方：出处胶囊、评分图标、撤销与引用整题。 */
export const LearningExtras = ({
  sessionId,
  message,
}: {
  sessionId: string
  message: AssistantMessage
}) => {
  const meta = message.learning
  const entry = message.id
  const panelOpen = useSearchPanel((state) => state.entry === entry)
  if (!meta || message.status !== 'done') {
    return null
  }
  return (
    <div className={styles.extras}>
      {meta.notes.length > 0 ? (
        <button
          type="button"
          className={clsx(styles.sources, panelOpen && styles.sourcesActive)}
          aria-label={`${meta.notes.length} 个网页`}
          onClick={() =>
            openSearchPanel(
              entry,
              <LearningNotes title={meta.title} notes={meta.notes} />
            )
          }
        >
          <span className={styles.logos}>
            {Array.from({ length: Math.min(4, meta.notes.length) }, (_, index) => (
              <SiteBadge
                key={index}
                site={siteAt(index * 3 + meta.notes.length)}
                className={styles.logo}
              />
            ))}
          </span>
          <span>{meta.notes.length} 个网页</span>
        </button>
      ) : null}
      <div className={styles.actions}>
        {RATE_LABELS.map((label, index) => {
          const tip = `${label}${meta.labels[index] ? ` · 下次 ${meta.labels[index]}` : ''}`
          return (
            <IconButton
              key={label}
              className={clsx(meta.rating === index + 1 && styles.rateSelected)}
              icon={<AnswerIcon index={index} />}
              tooltip={tip}
              tooltipPlacement="bottom"
              aria-label={tip}
              onClick={() => void rateAnswer(sessionId, message, index + 1)}
            />
          )
        })}
        <IconButton
          icon={<AnswerIcon index={4} />}
          tooltip="撤销"
          tooltipPlacement="bottom"
          aria-label="撤销"
          onClick={() => void undoRating(sessionId, message)}
        />
        <IconButton
          icon={<AnswerIcon index={5} />}
          tooltip="引用整个问题和答案"
          tooltipPlacement="bottom"
          aria-label="引用整个问题和答案"
          onClick={() => void shareLearningAnswer(sessionId, message)}
        />
      </div>
      {meta.notice ? <div className={styles.notice}>{meta.notice}</div> : null}
    </div>
  )
}
