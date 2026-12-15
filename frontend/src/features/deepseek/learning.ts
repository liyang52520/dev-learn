import { create } from 'zustand'
import { ApiError } from '@/shared/api/client'
import { fetchCardAnswer } from '@/features/review/api'
import { submitRating, submitUndo, touchCard } from '@/features/review/rate-core'
import type { ReviewCard } from '@/types/models'
import { getDraft, setDraftText } from '../chat/services/chat/drafts'
import {
  appendLearningNotice,
  patchLearningReply,
  startLearningReply,
  useChatStore,
} from '../chat/services/chat/store'
import type { AssistantMessage, LearningMeta } from '../chat/services/chat/types'
import {
  cardInPlay,
  currentCard,
  dropCard,
  ensureQueue,
  holdCard,
  queueReady,
  refreshQueue,
  releaseCard,
  setNextCard,
} from './cardQueue'

const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '')

/** typing：答案逐字输出期间禁用发送；filled：只有抽过题才允许提交。 */
export const useLearningUi = create<{ typing: boolean; filled: boolean }>(() => ({
  typing: false,
  filled: false,
}))

const setTyping = (typing: boolean) => useLearningUi.setState({ typing })

const setFilled = (filled: boolean) => useLearningUi.setState({ filled })

const guardAuth = (error: unknown) => {
  if (error instanceof ApiError && error.status === 401) {
    const redirect = encodeURIComponent(`${window.location.pathname}${window.location.search}`)
    window.location.assign(`${BASE}/admin/login?redirect=${redirect}`)
  }
}

const titleOf = (value: ReviewCard) => value.question?.title || value.qid

/**
 * 选中消息能否问 AI：只有当前这道题的消息可以。
 * 回答用它自己的 qid 判断；选中的是提问则看紧随其后的学习回答。
 */
export const learningQuestionScope = (messageId: string): string | undefined => {
  const qid = currentCard()?.qid
  if (!qid) {
    return undefined
  }
  const { activeId, sessionCache } = useChatStore.getState()
  const messages = activeId ? (sessionCache[activeId]?.messages ?? []) : []
  const index = messages.findIndex((message) => message.id === messageId)
  const own = messages[index]
  const answer = messages
    .slice(index + 1)
    .find(
      (message): message is AssistantMessage =>
        message.role === 'assistant' && Boolean(message.learning?.qid)
    )
  const messageQid =
    own?.role === 'assistant' && own.learning?.qid
      ? own.learning.qid
      : answer?.learning?.qid
  return messageQid === qid ? qid : undefined
}

/** 附件按钮：抽一张到期卡片，把题目填进输入框；没题时给出提示。 */
export const attachCard = (sessionId: string) => {
  // 手上这张还没评分：再抽还是同一道题，直接不响应（连提示都不给，免得像报错）
  if (cardInPlay()) {
    return
  }
  holdCard()
  void (async () => {
    if (!queueReady()) {
      try {
        await ensureQueue()
      } catch (error) {
        releaseCard()
        guardAuth(error)
        appendLearningNotice(sessionId, '题目暂时取不到，请稍后再试。')
        return
      }
    }
    const next = currentCard()
    if (!next) {
      releaseCard()
      appendLearningNotice(sessionId, '今天的复习已经全部完成了，明天再来吧。')
      return
    }
    setDraftText(sessionId, titleOf(next))
    setFilled(true)
  })()
}

export const submitLearning = (sessionId: string) => {
  if (useLearningUi.getState().typing) {
    return
  }
  const text = getDraft(sessionId).text.trim()
  if (!text) {
    return
  }
  if (!useLearningUi.getState().filled) {
    appendLearningNotice(sessionId, '请先点输入框左边的附件抽题。')
    return
  }
  setFilled(false)
  const messageId = startLearningReply(sessionId, text)
  if (!messageId) {
    return
  }
  void (async () => {
    if (!queueReady()) {
      try {
        await ensureQueue()
      } catch (error) {
        guardAuth(error)
        dropCard()
        patchLearningReply(sessionId, messageId, {
          status: 'done',
          text: '题目暂时取不到，请稍后再试。',
        })
        return
      }
    }
    const current = queueReady() ? currentCard() : null
    if (!current) {
      dropCard()
      patchLearningReply(sessionId, messageId, {
        status: 'done',
        text: '今天没有可复习的题目，明天再来吧。',
      })
      return
    }
    // 先挂上题目归属，逐字输出期间划词追问也能落到这道题
    patchLearningReply(sessionId, messageId, {
      learning: {
        qid: current.qid,
        title: titleOf(current),
        cardId: current.cardId,
        labels: current.labels,
        notes: [],
        rating: null,
        undoToken: null,
      },
    })
    setTyping(true)
    try {
      const answer = await fetchCardAnswer(current.qid)
      await typeText(sessionId, messageId, answer.answerMarkdown)
      const learning: LearningMeta = {
        qid: current.qid,
        title: titleOf(current),
        cardId: current.cardId,
        labels: current.labels,
        notes: answer.notes,
        rating: null,
        undoToken: null,
      }
      patchLearningReply(sessionId, messageId, { status: 'done', learning })
      // 卡片排队有效期有限，显示答案后先续期；失败交给评分时的重取处理。
      void touchCard(current.cardId)
    } catch (error) {
      guardAuth(error)
      // 答案没取到，这道题不能算答完：放开附件，让用户重新抽一张
      dropCard()
      patchLearningReply(sessionId, messageId, {
        status: 'done',
        text: '这道题的内容暂时取不到，请稍后再试。',
      })
    } finally {
      setTyping(false)
    }
  })()
}

/** 按帧逐字显示答案，整体控制在三秒左右，和对话里的流式输出观感一致。 */
const typeText = async (sessionId: string, messageId: string, markdown: string) => {
  if (!markdown) {
    return
  }
  const total = markdown.length
  const step = Math.max(4, Math.ceil(total / 220))
  for (let shown = step; shown < total; shown += step) {
    patchLearningReply(sessionId, messageId, { text: markdown.slice(0, shown) })
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  }
  patchLearningReply(sessionId, messageId, { text: markdown })
}

const patchMeta = (
  sessionId: string,
  message: AssistantMessage,
  next: Partial<LearningMeta>
) => {
  if (message.learning) {
    patchLearningReply(sessionId, message.id, {
      learning: { ...message.learning, ...next },
    })
  }
}

export const rateAnswer = async (
  sessionId: string,
  message: AssistantMessage,
  rating: number
) => {
  const meta = message.learning
  if (!meta || meta.cardId === null || meta.rating || meta.ratingPending) {
    return
  }
  patchMeta(sessionId, message, { ratingPending: true, notice: '' })
  // 与复习页共用同一个评分核心：409 时先重取同一张卡再评，保住用户点的评分。
  const outcome = await submitRating(meta.cardId, rating)
  if (outcome.kind === 'rated') {
    // 这张卡已经评完：`next` 成为下一张待抽的卡，附件重新可用
    releaseCard()
    setNextCard(outcome.result.next ?? null)
    patchMeta(sessionId, message, {
      rating,
      ratingPending: false,
      undoToken: outcome.result.undoToken || null,
    })
    return
  }
  if (outcome.kind === 'expired') {
    dropCard()
    patchMeta(sessionId, message, {
      ratingPending: false,
      notice: '这张卡已过期，请重新点附件抽题。',
    })
    return
  }
  guardAuth(outcome.error)
  // 网络之类的失败：这张卡还等着评分，先别让附件换题，让用户重按评分
  patchMeta(sessionId, message, {
    ratingPending: false,
    notice: '抱歉，这次评分没有提交成功，请再点一次。',
  })
}

export const undoRating = async (sessionId: string, message: AssistantMessage) => {
  const meta = message.learning
  if (!meta?.undoToken || meta.undoPending || !meta.rating) {
    return
  }
  patchMeta(sessionId, message, { undoPending: true })
  const cardId = meta.cardId ?? undefined
  const outcome = await submitUndo(meta.undoToken)
  if (outcome.kind === 'failed') {
    patchMeta(sessionId, message, {
      undoPending: false,
      notice: '撤销没有成功，请稍后再试。',
    })
    return
  }
  if (outcome.kind === 'expired') {
    patchMeta(sessionId, message, {
      undoPending: false,
      undoToken: null,
      notice: '这次评分已经不能撤销了，原评分保持不变。',
    })
    return
  }
  // 撤销成功后服务端已把这张卡放回待评分表，重评不依赖下面这次刷新。
  patchMeta(sessionId, message, { rating: null, undoToken: null, undoPending: false })
  try {
    const recovered = await refreshQueue(cardId)
    if (recovered) {
      // 这道题又回到手上（还等着评分）：附件不再抽新题，输入框空着就把题面填回去
      holdCard()
      if (!getDraft(sessionId).text.trim()) {
        setDraftText(sessionId, titleOf(recovered))
      }
      setFilled(true)
    }
  } catch (error) {
    guardAuth(error)
  }
}

/** 题库后台按 /admin/study?tab=bank&topic=&qid= 直接打开编辑器 */
export const editUrl = (qid: string) => {
  const parts = qid.split('/')
  const topicId = parts.shift() ?? ''
  return (
    `${BASE}/admin/study?tab=bank&topic=${encodeURIComponent(topicId)}` +
    `&qid=${encodeURIComponent(parts.join('/'))}`
  )
}
