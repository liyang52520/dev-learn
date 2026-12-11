/**
 * 评分与撤销的唯一实现：复习页（`useReviewSession`）与伪装学习页（`disguise/learning.ts`）
 * 共用这一份，两条链路的行为必须完全一致。
 *
 * 后端 409 有两种来源，处理方式不同：
 * - `card_not_pending` / `stale_card`：卡片已不在待评分表（30 分钟过期、服务重启、
 *   别的标签页处理过），或调度器拒绝了这个状态。`/api/review/queue` 会把取到的卡
 *   重新登记进待评分表，因此「重取队列 → 找到同一张卡 → 重新提交同一个评分」
 *   是能成功的；
 * - 找不到同一张卡时才放弃，由调用方给出「这张卡已过期」的提示。
 *
 * **不要加「先核对队首」的预检查**：Anki 的评分只核对当前缓存的队首，而这个缓存
 * 只在取卡时刷新。干等很久再评分本来就能成功（另一张卡到点了也不影响）；一旦我们
 * 自己多调一次 `get_queued_cards`，反而会刷新缓存、把用户屏幕上这张挤掉，让原本
 * 能评的卡变成 409。`/stats` 同理，已改成复用取卡时的计数缓存。
 *
 * 复习页此前的做法是遇到 409 直接 `loadNext()`，把用户刚点的评分悄悄丢掉——
 * 这是本次修复的核心问题，不要改回「遇错就换卡」。
 */

import { ApiError, errorMessage } from '@/shared/api/client'
import type { AnswerResult, ReviewCard, ReviewQueue } from '@/types/models'

import * as reviewApi from './api'
import { currentClientId } from './client-id'

/** 重取队列时多要几张，否则目标卡排在第 2 位之后就找不回来。 */
const RECOVER_LIMIT = 20

export type RateOutcome =
  | { kind: 'rated'; result: AnswerResult; cardId: number }
  /** 卡片已过期且找不回来：调用方应提示用户重新取卡。 */
  | { kind: 'expired'; cardId: number }
  /** 其它失败：调用方决定是提示还是进入错误态。 */
  | { kind: 'failed'; error: unknown; message: string }

export type UndoOutcome =
  | { kind: 'undone'; cardId: number | null }
  | { kind: 'expired' }
  | { kind: 'failed'; message: string }

const isConflict = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 409

/**
 * 重取队列并找出指定卡片。返回 `null` 表示这张卡已经不在队列里了。
 * 注意：`/api/review/queue` 会把返回的卡登记为待评分，所以拿到它就等于重新获得了评分资格。
 */
export async function recoverCard(cardId: number): Promise<ReviewCard | null> {
  const queue: ReviewQueue = await reviewApi.fetchQueue(RECOVER_LIMIT)
  return queue.cards.find((card) => card.cardId === cardId) ?? null
}

/**
 * 提交评分；遇到 409 时先尝试重取同一张卡再评一次，保住用户的评分。
 * 只重试一次：第二次仍冲突说明卡片状态确实已经变了。
 */
export async function submitRating(cardId: number, rating: number): Promise<RateOutcome> {
  try {
    const result = await reviewApi.submitAnswer({
      cardId,
      rating,
      clientId: currentClientId(),
    })
    return { kind: 'rated', result, cardId }
  } catch (error) {
    if (!isConflict(error)) {
      return { kind: 'failed', error, message: errorMessage(error) }
    }
    try {
      const recovered = await recoverCard(cardId)
      if (!recovered) {
        return { kind: 'expired', cardId }
      }
      const result = await reviewApi.submitAnswer({
        cardId,
        rating,
        clientId: currentClientId(),
      })
      return { kind: 'rated', result, cardId }
    } catch (retryError) {
      if (isConflict(retryError)) {
        return { kind: 'expired', cardId }
      }
      return { kind: 'failed', error: retryError, message: errorMessage(retryError) }
    }
  }
}

/**
 * 撤销最近一次评分。撤销成功后服务端会把卡片按评分前的调度状态重新放回待评分表，
 * 因此紧接着重新评同一张卡不需要再取队列。
 */
export async function submitUndo(token: string): Promise<UndoOutcome> {
  try {
    await reviewApi.undoAnswer({ token, clientId: currentClientId() })
    return { kind: 'undone', cardId: null }
  } catch (error) {
    if (error instanceof ApiError && (error.status === 409 || error.code === 'undo_expired')) {
      return { kind: 'expired' }
    }
    return { kind: 'failed', message: errorMessage(error) }
  }
}

/** 显示答案前续期；过期不算错误，调用方重新取卡即可。 */
export async function touchCard(cardId: number): Promise<'ok' | 'expired' | 'failed'> {
  try {
    await reviewApi.touchCard({ cardId })
    return 'ok'
  } catch (error) {
    if (isConflict(error)) {
      return 'expired'
    }
    return 'failed'
  }
}
