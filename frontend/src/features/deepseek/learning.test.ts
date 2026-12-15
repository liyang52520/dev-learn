import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AnswerResult, ReviewCard, ReviewQueue } from '@/types/models'

import type * as ReviewApiModule from '@/features/review/api'

type ReviewApi = typeof ReviewApiModule

/** 伪装学习页的复习交互全部经由 review/api，这里整组替换成可编排的假实现。 */
const api = vi.hoisted(() => ({
  fetchQueue: vi.fn<ReviewApi['fetchQueue']>(),
  fetchCardAnswer: vi.fn<ReviewApi['fetchCardAnswer']>(),
  submitAnswer: vi.fn<ReviewApi['submitAnswer']>(),
  touchCard: vi.fn<ReviewApi['touchCard']>(),
  undoAnswer: vi.fn<ReviewApi['undoAnswer']>(),
}))

vi.mock('@/features/review/api', () => api)

/** 学习会话 id 是 UUID 形态的常量（会出现在地址栏里），这里固定一份，并用第一个用例守住它不漂移。 */
const SESSION = 'a3f5c1d8-6b24-4e79-9c0a-7d51e2b8f463'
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

type LearningModule = typeof import('./learning')
type StoreModule = typeof import('../chat/services/chat/store')
type DraftsModule = typeof import('../chat/services/chat/drafts')

let learning: LearningModule
let store: StoreModule
let drafts: DraftsModule
let ApiError: typeof import('@/shared/api/client').ApiError

/** 学习会话只活在内存里，每个用例重新加载模块即可拿到干净状态。 */
const session = () => {
  const value = store.useChatStore.getState().sessionCache[SESSION]
  if (!value) throw new Error('学习会话不存在')
  return value
}

const reply = () => {
  const found = session().messages.find((message) => message.role === 'assistant')
  if (!found || found.role !== 'assistant') throw new Error('学习会话里没有回答')
  return found
}

const lastText = () => {
  const list = session().messages.filter((message) => message.role === 'assistant')
  const block = list.at(-1)?.blocks[0]
  return block?.type === 'text' ? block.text : ''
}

/** 抽题 → 发送 → 等答案输出完成，返回带回题目归属的回答。 */
const submitCard = async () => {
  api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))
  api.fetchCardAnswer.mockResolvedValue({
    answerHtml: '<p>答案正文</p>',
    answerMarkdown: '答案正文',
    notes: [],
  })
  api.touchCard.mockResolvedValue({ ok: true })
  learning.attachCard(SESSION)
  await vi.waitFor(() => expect(drafts.getDraft(SESSION).text).toBe('题目1'))
  learning.submitLearning(SESSION)
  await vi.waitFor(() => expect(reply().status).toBe('done'))
  return reply()
}

beforeEach(async () => {
  vi.resetModules()
  Object.values(api).forEach((fn) => fn.mockReset())
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    return globalThis.setTimeout(() => cb(performance.now()), 0)
  })
  learning = await import('./learning')
  store = await import('../chat/services/chat/store')
  drafts = await import('../chat/services/chat/drafts')
  ;({ ApiError } = await import('@/shared/api/client'))
  store.ensureLearningSession()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('伪装页学习会话', () => {
  it('先停在新建对话页，手动点开侧栏里的学习会话才进入', () => {
    const state = store.useChatStore.getState()

    expect(state.activeId).toBeNull()
    expect(state.sessions.some((item) => item.id === SESSION && item.kind === 'learning')).toBe(
      true
    )

    store.selectSession(SESSION)

    expect(store.useChatStore.getState().activeId).toBe(SESSION)
  })

  it('学习会话 id 是 UUID 形态，地址栏里看不出是伪造的', () => {
    expect(store.LEARNING_SESSION_ID).toBe(SESSION)
    expect(SESSION).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
  })

  it('抽题把题面填进输入框并允许提交', async () => {
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))

    learning.attachCard(SESSION)

    await vi.waitFor(() => expect(drafts.getDraft(SESSION).text).toBe('题目1'))
    expect(learning.useLearningUi.getState().filled).toBe(true)
  })

  it('没有到期题时在会话里给出提示', async () => {
    api.fetchQueue.mockResolvedValue(queueOf())

    learning.attachCard(SESSION)

    await vi.waitFor(() => expect(lastText()).toContain('全部完成'))
    expect(learning.useLearningUi.getState().filled).toBe(false)
  })

  it('抽到的题还没评分时再点附件不响应，不会把同一道题再填一遍', async () => {
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1), makeCard(2)))

    learning.attachCard(SESSION)
    await vi.waitFor(() => expect(drafts.getDraft(SESSION).text).toBe('题目1'))

    learning.attachCard(SESSION)

    // 连队列都不重取：手上还是这道题，再抽还是它
    expect(api.fetchQueue).toHaveBeenCalledTimes(1)
    expect(drafts.getDraft(SESSION).text).toBe('题目1')
    expect(learning.useLearningUi.getState().filled).toBe(true)
    expect(session().messages).toHaveLength(0)
  })

  it('答完题还没评分时再点附件也不响应', async () => {
    await submitCard()

    learning.attachCard(SESSION)

    // 发送后草稿已清空，附件不再把同一道题填回来
    expect(api.fetchQueue).toHaveBeenCalledTimes(1)
    expect(drafts.getDraft(SESSION).text).toBe('')
    expect(session().messages).toHaveLength(2)
  })

  it('评分之后附件才重新可用，抽出下一张卡', async () => {
    const message = await submitCard()
    api.submitAnswer.mockResolvedValue(answerResult(makeCard(2)))
    await learning.rateAnswer(SESSION, message, 3)

    learning.attachCard(SESSION)

    await vi.waitFor(() => expect(drafts.getDraft(SESSION).text).toBe('题目2'))
    expect(learning.useLearningUi.getState().filled).toBe(true)
  })

  it('评分成功后放弃再抽题也不会把同一道题答两遍', async () => {
    const message = await submitCard()
    api.submitAnswer.mockResolvedValue(answerResult(null))
    await learning.rateAnswer(SESSION, message, 3)

    learning.attachCard(SESSION)

    await vi.waitFor(() => expect(lastText()).toContain('全部完成'))
  })

  it('撤销评分后这张题回到手上，附件又不再响应', async () => {
    const message = await submitCard()
    api.submitAnswer.mockResolvedValue(answerResult(makeCard(2)))
    await learning.rateAnswer(SESSION, message, 3)
    api.undoAnswer.mockResolvedValue({ counts, dueTotal: 0, progress })
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1), makeCard(2)))

    await learning.undoRating(SESSION, reply())
    const calls = api.fetchQueue.mock.calls.length
    learning.attachCard(SESSION)

    // 撤销把这张题填回输入框，附件也不再抽新题
    expect(api.fetchQueue).toHaveBeenCalledTimes(calls)
    expect(drafts.getDraft(SESSION).text).toBe('题目1')
    expect(learning.useLearningUi.getState().filled).toBe(true)
  })

  it('没抽题就发送时要求先抽题', () => {
    drafts.setDraftText(SESSION, '题目1')

    learning.submitLearning(SESSION)

    expect(lastText()).toContain('请先点输入框左边')
  })

  it('发送后补全答案、写入题目归属并给卡片续期', async () => {
    const message = await submitCard()

    expect(message.learning?.qid).toBe('java/jvm/1')
    expect(message.learning?.cardId).toBe(1)
    expect(message.blocks[0]).toMatchObject({ type: 'text', text: '答案正文' })
    expect(api.touchCard).toHaveBeenCalledWith({ cardId: 1 })
  })

  it('评分成功写入评分与撤销凭证', async () => {
    const message = await submitCard()
    api.submitAnswer.mockResolvedValue(answerResult(makeCard(2)))

    await learning.rateAnswer(SESSION, message, 3)

    const rated = reply()
    expect(rated.learning?.rating).toBe(3)
    expect(rated.learning?.undoToken).toBe('undo-1')
    expect(api.submitAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: 1, rating: 3 })
    )
  })

  it('过期卡已不在队列时放弃评分并提示重新抽题', async () => {
    const message = await submitCard()
    api.fetchQueue.mockResolvedValue(queueOf())
    api.submitAnswer.mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡已过期'))

    await learning.rateAnswer(SESSION, message, 3)

    const current = reply()
    expect(api.submitAnswer).toHaveBeenCalledTimes(1)
    expect(current.learning?.rating).toBeNull()
    expect(current.learning?.ratingPending).toBe(false)
    expect(current.learning?.notice).toContain('已过期')
  })

  it('评分遇到 stale_card 时重取同一张卡并重试，不丢评分', async () => {
    const message = await submitCard()
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1), makeCard(2)))
    api.submitAnswer
      .mockRejectedValueOnce(new ApiError(409, 'stale_card', '这张卡的状态已变化'))
      .mockResolvedValueOnce(answerResult(makeCard(2)))

    await learning.rateAnswer(SESSION, message, 3)

    const current = reply()
    expect(api.submitAnswer).toHaveBeenCalledTimes(2)
    expect(current.learning?.rating).toBe(3)
  })

  it('撤销评分后清掉评分并重新取回该卡', async () => {
    const message = await submitCard()
    api.submitAnswer.mockResolvedValue(answerResult(makeCard(2)))
    await learning.rateAnswer(SESSION, message, 3)
    api.undoAnswer.mockResolvedValue({ counts, dueTotal: 0, progress })
    api.fetchQueue.mockResolvedValue(queueOf(makeCard(1)))

    await learning.undoRating(SESSION, reply())

    const undone = reply()
    expect(undone.learning?.rating).toBeNull()
    expect(undone.learning?.undoToken).toBeNull()
    expect(api.undoAnswer).toHaveBeenCalledWith({
      token: 'undo-1',
      clientId: expect.any(String),
    })
  })
})
