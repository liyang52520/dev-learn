import copyIcon from './icons/answer-copy.svg?raw'
import refreshIcon from './icons/answer-refresh.svg?raw'
import likeIcon from './icons/answer-like.svg?raw'
import dislikeIcon from './icons/answer-dislike.svg?raw'
import voiceIcon from './icons/answer-voice.svg?raw'
import shareIcon from './icons/answer-share.svg?raw'
import styles from './learning.module.css'

/** 官方回答操作栏的六个图标，顺序为：复制、重新生成、点赞、点踩、朗读、分享。 */
export const ANSWER_ICONS = [copyIcon, refreshIcon, likeIcon, dislikeIcon, voiceIcon, shareIcon]
export const ANSWER_TIPS = ['复制', '重新生成', '点赞', '点踩', '朗读', '分享']

export const AnswerIcon = ({ index }: { index: number }) => (
  <span
    className={styles.icon}
    dangerouslySetInnerHTML={{ __html: ANSWER_ICONS[index] }}
  />
)
