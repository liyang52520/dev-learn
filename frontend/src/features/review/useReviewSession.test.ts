import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/shared/api/client'
import type { AnswerResult, ReviewCard, ReviewQueue, ReviewStats, StudyNote } from '@/types/models'

import type * as ReviewApiModule from './api'
import { useReviewSession } from './useReviewSession'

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

const answerResult = (next: ReviewCard | null): AnswerResult => ({
  counts,
  dueTotal: 0,
  progress,
  next,
  undoToken: 'undo-1',
})

const stats = (overrides: Partial<ReviewStats> = {}): ReviewStats => ({
  counts,
  dueTotal: 0,
  phase: 'review',
  todayKey: '2026-12-02',
  today: 0,
  todayNew: 0,
  todayReview: 0,
  todayRelearn: 0,
  newPerDay: 20,
  revPerDay: 200,
  newPaused: false,
  reviewPaused: false,
  reviewQuotaUsed: 0,
  newIgnoreReviewLimit: false,
  newLimitHit: false,
  reviewLimitHit: false,
  streak: 0,
  totalReviews: 0,
  totalAnswers: 0,
  totalCards: 0,
  learnedCards: 0,
  dueTomorrow: 0,
  nextDueEpoch: null,
  canUndo: false,
  undoToken: null,
  newRemaining: 0,
  lastBackup: null,
  days: [],
  ...overrides,
})

/** 挂载后等到第一张卡就位。 */
const mountReady = async () => {
  const rendered = renderHook(() => useReviewSession())
  await waitFor(() => expect(rendered.result.current.phase).toBe('question'))
  return rendered
}

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset())
  sessionStorage.clear()
  api.fetchStats.mockResolvedValue(stats())
})

describe('复习会话', () => {
  it('进入页面取到第一张卡', async () => {
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))

    const { result } = await mountReady()

    expect(result.current.card?.cardId).toBe(1)
    expect(result.current.busy).toBe(false)
  })

  it('评分成功后切到下一张并累计本轮进度', async () => {
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))
    api.submitAnswer.mockResolvedValue(answerResult(makeCard(2)))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.rate(3)
    })

    await waitFor(() => expect(result.current.card?.cardId).toBe(2))
    expect(result.current.reviewed).toBe(1)
    expect(result.current.canUndo).toBe(true)
    expect(result.current.phase).toBe('question')
  })

  it('评分遇到过期卡时自动重新取卡', async () => {
    // 409 → 先重取队列找同一张卡（找不到）→ 才换下一张。
    api.fetchQueue
      .mockResolvedValueOnce(queueOf(makeCard(1)))
      .mockResolvedValueOnce(queueOf(makeCard(2)))
      .mockResolvedValueOnce(queueOf(makeCard(2)))
    api.submitAnswer.mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡已过期'))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.rate(3)
    })

    await waitFor(() => expect(result.current.card?.cardId).toBe(2))
    expect(result.current.phase).toBe('question')
    expect(result.current.reviewed).toBe(0)
  })

  it('评分遇到 409 但卡片仍可找回时，评分不丢且本轮计数增加', async () => {
    // 核心回归：旧实现在 409 时直接换卡，用户点的评分被静默丢弃。
    api.fetchQueue
      .mockResolvedValueOnce(queueOf(makeCard(1)))
      .mockResolvedValueOnce(queueOf(makeCard(1), makeCard(2)))
    api.submitAnswer
      .mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡已过期'))
      .mockResolvedValueOnce(answerResult(makeCard(2)))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.rate(3)
    })

    await waitFor(() => expect(result.current.card?.cardId).toBe(2))
    expect(api.submitAnswer).toHaveBeenCalledTimes(2)
    expect(api.submitAnswer).toHaveBeenLastCalledWith(
      expect.objectContaining({ cardId: 1, rating: 3 }),
    )
    expect(result.current.reviewed).toBe(1)
    expect(result.current.phase).toBe('question')
  })

  it('评分 409 且卡片找不回时才换卡，并提示已过期', async () => {    api.fetchQueue
      .mockResolvedValueOnce(queueOf(makeCard(1)))
      .mockResolvedValueOnce(queueOf(makeCard(2)))
      .mockResolvedValueOnce(queueOf(makeCard(2)))
    api.submitAnswer.mockRejectedValueOnce(new ApiError(409, 'card_not_pending', '不在待评分表'))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.rate(3)
    })

    await waitFor(() => expect(result.current.card?.cardId).toBe(2))
    expect(api.submitAnswer).toHaveBeenCalledTimes(1)
    expect(result.current.reviewed).toBe(0)
    expect(result.current.toast).toContain('过期')
  })

  it('评分遇到 stale_card 时重取同一张卡并重试，评分不能丢', async () => {
    // 服务端只在「有人刷新过调度队列、且有学习卡刚好到点」时回 stale_card。
    // 重取队列会把这张卡重新登记为待评分，重试通常成功——用户点的评分必须保住，
    // 不能像旧实现那样直接换卡把它丢掉。
    api.fetchQueue
      .mockResolvedValueOnce(queueOf(makeCard(1)))
      .mockResolvedValueOnce(queueOf(makeCard(1)))
      .mockResolvedValueOnce(queueOf(makeCard(2)))
    api.submitAnswer
      .mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡的状态已变化'))
      .mockResolvedValueOnce(answerResult(makeCard(2)))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.rate(3)
    })

    await waitFor(() => expect(result.current.card?.cardId).toBe(2))
    expect(result.current.phase).toBe('question')
    expect(result.current.reviewed).toBe(1)
    expect(api.submitAnswer).toHaveBeenCalledTimes(2)
  })

  it('评分失败进入错误态并保留服务端提示', async () => {
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))
    api.submitAnswer.mockRejectedValueOnce(new ApiError(500, 'internal_error', '服务器开小差了'))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.rate(3)
    })

    await waitFor(() => expect(result.current.phase).toBe('error'))
    expect(result.current.error).toBe('服务器开小差了')
    expect(result.current.errorStatus).toBe(500)
  })

  it('显示答案前先续期，再取答案与笔记', async () => {
    const notes: StudyNote[] = [{ label: '笔记1', kind: 'markdown', files: [], html: '<p>笔记</p>' }]
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))
    api.touchCard.mockResolvedValue({ ok: true })
    api.fetchCardAnswer.mockResolvedValue({
      answerHtml: '<p>答案</p>',
      answerMarkdown: '答案',
      notes,
    })
    const { result } = await mountReady()

    await act(async () => {
      await result.current.reveal()
    })

    expect(api.touchCard).toHaveBeenCalledWith({ cardId: 1 })
    expect(result.current.phase).toBe('answer')
    expect(result.current.answerHtml).toBe('<p>答案</p>')
    expect(result.current.notes).toEqual(notes)
  })

  it('显示答案时卡片已过期则重新取卡，不贴旧答案', async () => {
    api.fetchQueue
      .mockResolvedValueOnce(queueOf(makeCard(1)))
      .mockResolvedValueOnce(queueOf(makeCard(2)))
    api.touchCard.mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡已过期'))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.reveal()
    })

    await waitFor(() => expect(result.current.card?.cardId).toBe(2))
    expect(api.fetchCardAnswer).not.toHaveBeenCalled()
    expect(result.current.phase).toBe('question')
  })

  it('撤销评分后回退本轮计数并收回撤销入口', async () => {
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))
    api.submitAnswer.mockResolvedValue(answerResult(makeCard(2)))
    api.undoAnswer.mockResolvedValue({ counts, dueTotal: 0, progress })
    const { result } = await mountReady()

    await act(async () => {
      await result.current.rate(3)
    })
    await waitFor(() => expect(result.current.canUndo).toBe(true))

    await act(async () => {
      await result.current.undo()
    })

    await waitFor(() => expect(result.current.reviewed).toBe(0))
    expect(result.current.canUndo).toBe(false)
  })

  it('没有撤销凭证时只提示、不发请求', async () => {
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))
    const { result } = await mountReady()

    await act(async () => {
      await result.current.undo()
    })

    expect(api.undoAnswer).not.toHaveBeenCalled()
    expect(result.current.toast).toContain('没有可撤销的评分')
  })
})
