import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api/client'
import type { AnswerResult, ReviewCard, ReviewQueue } from '@/types/models'

import type * as ReviewApiModule from './api'
import { recoverCard, submitRating, submitUndo, touchCard } from './rate-core'

type ReviewApi = typeof ReviewApiModule

const api = vi.hoisted(() => ({
  fetchQueue: vi.fn<ReviewApi['fetchQueue']>(),
  fetchStats: vi.fn<ReviewApi['fetchStats']>(),
  fetchLapses: vi.fn<ReviewApi['fetchLapses']>(),
  fetchCardAnswer: vi.fn<ReviewApi['fetchCardAnswer']>(),
  submitAnswer: vi.fn<ReviewApi['submitAnswer']>(),
  touchCard: vi.fn<ReviewApi['touchCard']>(),
  undoAnswer: vi.fn<ReviewApi['undoAnswer']>(),
  submitCardAction: vi.fn<ReviewApi['submitCardAction']>(),
}))

vi.mock('./api', () => api)

const counts = { new: 0, learning: 0, review: 0 }
const progress = {
  today: 1,
  todayNew: 1,
  todayReview: 0,
  todayRelearn: 0,
  newRemaining: 0,
  canUndo: true,
  undoToken: 'undo-1',
}

const makeCard = (cardId: number): ReviewCard => ({
  cardId,
  qid: `java/jvm/${cardId}`,
  state: 'new',
  labels: [],
  flag: 0,
  question: {
    title: `题目${cardId}`,
    aliases: [],
    summary: [],
    note: '',
    topic: 'jvm',
    topicId: 'java/jvm',
    hasAnswer: true,
  },
})

const queueOf = (...cards: ReviewCard[]): ReviewQueue => ({ cards, counts, dueTotal: cards.length })

const result = (next: ReviewCard | null): AnswerResult => ({
  counts,
  dueTotal: 0,
  progress,
  next,
  undoToken: 'undo-2',
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('submitRating', () => {
  it('正常评分直接返回结果', async () => {
    api.submitAnswer.mockResolvedValueOnce(result(makeCard(2)))

    const outcome = await submitRating(1, 3)

    expect(outcome.kind).toBe('rated')
    expect(api.fetchQueue).not.toHaveBeenCalled()
    expect(api.submitAnswer).toHaveBeenCalledTimes(1)
  })

  it('409 时重取同一张卡并重新提交，评分不丢', async () => {
    // 这是核心回归：旧实现遇到 409 直接换下一张，用户点的评分被静默丢弃。
    api.submitAnswer
      .mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡已过期'))
      .mockResolvedValueOnce(result(makeCard(2)))
    api.fetchQueue.mockResolvedValueOnce(queueOf(makeCard(1), makeCard(2)))

    const outcome = await submitRating(1, 3)

    expect(outcome.kind).toBe('rated')
    expect(api.fetchQueue).toHaveBeenCalledWith(20)
    expect(api.submitAnswer).toHaveBeenCalledTimes(2)
    expect(api.submitAnswer).toHaveBeenLastCalledWith(expect.objectContaining({ cardId: 1, rating: 3 }))
  })

  it('重取队列里找不到这张卡时判定为过期，不再重试', async () => {
    api.submitAnswer.mockRejectedValueOnce(new ApiError(409, 'card_not_pending', '不在待评分表'))
    api.fetchQueue.mockResolvedValueOnce(queueOf(makeCard(2), makeCard(3)))

    const outcome = await submitRating(1, 3)

    expect(outcome.kind).toBe('expired')
    expect(api.submitAnswer).toHaveBeenCalledTimes(1)
  })

  it('stale_card 会重取队列并重试一次，保住用户的评分', async () => {
    // 服务端只有在「有人刷新过调度队列、且有学习卡刚好到点」时才回 stale_card，
    // 此时重取队列能把这张卡重新登记为待评分，重试通常就能成功。
    api.submitAnswer
      .mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡的状态已变化'))
      .mockResolvedValueOnce(result(makeCard(2)))
    api.fetchQueue.mockResolvedValueOnce(queueOf(makeCard(1)))

    const outcome = await submitRating(1, 3)

    expect(outcome.kind).toBe('rated')
    expect(api.fetchQueue).toHaveBeenCalledTimes(1)
    expect(api.submitAnswer).toHaveBeenCalledTimes(2)
  })

  it('重试仍然 409 时判定为过期，只重试一次', async () => {
    api.submitAnswer.mockRejectedValue(new ApiError(409, 'stale_card', '这张卡已过期'))
    api.fetchQueue.mockResolvedValueOnce(queueOf(makeCard(1)))

    const outcome = await submitRating(1, 3)

    expect(outcome.kind).toBe('expired')
    expect(api.submitAnswer).toHaveBeenCalledTimes(2)
    expect(api.fetchQueue).toHaveBeenCalledTimes(1)
  })

  it('重试时遇到非 409 错误按失败处理并带上提示', async () => {
    api.submitAnswer
      .mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡已过期'))
      .mockRejectedValueOnce(new ApiError(500, 'internal_error', '服务器开小差了'))
    api.fetchQueue.mockResolvedValueOnce(queueOf(makeCard(1)))

    const outcome = await submitRating(1, 3)

    expect(outcome.kind).toBe('failed')
    if (outcome.kind === 'failed') {
      expect(outcome.message).toBe('服务器开小差了')
    }
  })

  it('非 409 错误不触发重取', async () => {
    api.submitAnswer.mockRejectedValueOnce(new ApiError(500, 'internal_error', '服务器开小差了'))

    const outcome = await submitRating(1, 3)

    expect(outcome.kind).toBe('failed')
    expect(api.fetchQueue).not.toHaveBeenCalled()
  })
})

describe('recoverCard', () => {
  it('在队列里找到目标卡', async () => {
    api.fetchQueue.mockResolvedValueOnce(queueOf(makeCard(1), makeCard(2)))
    await expect(recoverCard(2)).resolves.toMatchObject({ cardId: 2 })
  })

  it('找不到时返回 null', async () => {
    api.fetchQueue.mockResolvedValueOnce(queueOf(makeCard(2)))
    await expect(recoverCard(1)).resolves.toBeNull()
  })
})

describe('submitUndo', () => {
  it('撤销成功', async () => {
    api.undoAnswer.mockResolvedValueOnce({ counts, dueTotal: 0, progress })
    await expect(submitUndo('undo-1')).resolves.toMatchObject({ kind: 'undone' })
  })

  it('409 视为凭证过期', async () => {
    api.undoAnswer.mockRejectedValueOnce(new ApiError(409, 'undo_expired', '已失效'))
    await expect(submitUndo('undo-1')).resolves.toMatchObject({ kind: 'expired' })
  })

  it('其它错误按失败处理', async () => {
    api.undoAnswer.mockRejectedValueOnce(new ApiError(500, 'internal_error', '服务器开小差了'))
    const outcome = await submitUndo('undo-1')
    expect(outcome.kind).toBe('failed')
    if (outcome.kind === 'failed') expect(outcome.message).toBe('服务器开小差了')
  })
})

describe('touchCard', () => {
  it('成功返回 ok', async () => {
    api.touchCard.mockResolvedValueOnce({ ok: true })
    await expect(touchCard(1)).resolves.toBe('ok')
  })

  it('409 返回 expired', async () => {
    api.touchCard.mockRejectedValueOnce(new ApiError(409, 'stale_card', '已过期'))
    await expect(touchCard(1)).resolves.toBe('expired')
  })

  it('其它错误返回 failed', async () => {
    api.touchCard.mockRejectedValueOnce(new ApiError(500, 'internal_error', '崩了'))
    await expect(touchCard(1)).resolves.toBe('failed')
  })
})
