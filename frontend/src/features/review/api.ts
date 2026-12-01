import { apiGet, apiSend } from '@/shared/api/client'
import { currentClientId } from './client-id'
import type {
  AnswerPayload,
  AnswerResult,
  CardActionPayload,
  CardActionResult,
  CardAnswer,
  LapseList,
  ReviewQueue,
  ReviewStats,
  TouchPayload,
  TouchResult,
  UndoPayload,
  UndoResult,
} from '@/types/models'

export function fetchQueue(limit = 1): Promise<ReviewQueue> {
  return apiGet<ReviewQueue>('/api/review/queue', { limit })
}

export function fetchStats(): Promise<ReviewStats> {
  // 带上标签页 id，刷新页面后仍能认出「本标签页最近一次评分」的撤销凭证。
  return apiGet<ReviewStats>('/api/review/stats', { clientId: currentClientId() })
}

export function fetchLapses(): Promise<LapseList> {
  return apiGet<LapseList>('/api/review/lapses')
}

export function fetchCardAnswer(qid: string): Promise<CardAnswer> {
  return apiGet<CardAnswer>('/api/review/card-answer', { qid })
}

export function submitAnswer(payload: AnswerPayload): Promise<AnswerResult> {
  return apiSend<AnswerResult>('POST', '/api/review/answer', payload)
}

export function touchCard(payload: TouchPayload): Promise<TouchResult> {
  return apiSend<TouchResult>('POST', '/api/review/touch', payload)
}

export function undoAnswer(payload: UndoPayload): Promise<UndoResult> {
  return apiSend<UndoResult>('POST', '/api/review/undo', payload)
}

export function submitCardAction(payload: CardActionPayload): Promise<CardActionResult> {
  return apiSend<CardActionResult>('POST', '/api/review/card-action', payload)
}
