/**
 * 学习会话的当前题卡与「在手上」状态：只在伪装学习页的内存里流转，不写对话存储。
 *
 * `inPlay` 表示这张卡已经填进输入框、或已作答但还没评分。这期间再点附件不该响应：
 * `card` 没变，再抽一次还是同一道题，重复提交等于给一张卡答两遍。
 * 评分成功、卡片过期、取题失败时放开；撤销会把这张卡拿回来，于是重新锁上。
 */
import { fetchQueue } from '@/features/review/api'
import type { ReviewCard } from '@/types/models'

let card: ReviewCard | null = null
let ready = false
let queueTask: Promise<void> | null = null
let inPlay = false

export const currentCard = () => card
export const queueReady = () => ready
export const cardInPlay = () => inPlay
export const holdCard = () => {
  inPlay = true
}
export const releaseCard = () => {
  inPlay = false
}

/** 首次取队列；并发点击共用同一个请求。失败时抛出，由调用方决定怎么提示。 */
export const ensureQueue = () => {
  queueTask ??= fetchQueue(5)
    .then((data) => {
      ready = true
      card = data.cards[0] ?? null
    })
    .catch((error: unknown) => {
      ready = false
      throw error
    })
    .finally(() => {
      queueTask = null
    })
  return queueTask
}

/** 刷新队列并尽量保住指定的卡片：撤销或排队过期后仍能评同一题。 */
export const refreshQueue = async (cardId?: number) => {
  const data = await fetchQueue(cardId ? 20 : 5)
  ready = true
  const recovered = cardId ? (data.cards.find((item) => item.cardId === cardId) ?? null) : null
  // 找回了原来那张就用它（撤销后用户还要评这一题），否则退回队首
  card = recovered ?? data.cards[0] ?? null
  return card
}

/** 评分成功：`next` 直接成为下一张待抽的卡，队列仍然有效。 */
export const setNextCard = (next: ReviewCard | null) => {
  card = next
  ready = true
}

/** 这张卡用不了了（过期、取题失败、队列已空）：连缓存一起丢掉，下一次点附件重新取队列。 */
export const dropCard = () => {
  card = null
  ready = false
  inPlay = false
}
