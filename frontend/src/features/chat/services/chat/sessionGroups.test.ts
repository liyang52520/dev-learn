import { describe, expect, it } from 'vitest'

import { groupSessions } from './sessionGroups'
import type { SessionSummary } from './types'

const DAY = 86_400_000

/** 以本地时间构造时间戳，避免测试受运行机器时区影响 */
const local = (month: number, day: number, hour = 12) =>
  new Date(2026, month - 1, day, hour).getTime()

const session = (id: string, updatedAt: number): SessionSummary => ({
  id,
  title: id,
  createdAt: updatedAt,
  updatedAt,
})

const labels = (sessions: SessionSummary[], now: number) =>
  groupSessions(sessions, now, (key) => key).map((group) => group.key)

/**
 * 侧栏时间分组与官方一致：今天 / 昨天 / 7 天内 / 30 天内 / 更早。
 * 边界按本地日历天计算，`now` 固定成 2026-12-14 中午。
 */
describe('会话时间分组', () => {
  const now = local(12, 14, 12)

  it('按日历天落到对应分组', () => {
    expect(
      labels(
        [
          session('today', local(12, 14, 9)),
          session('yesterday', local(12, 13, 23)),
          session('week', local(12, 12, 9)),
          session('month', local(11, 20, 9)),
          session('earlier', local(10, 1, 9)),
        ],
        now
      )
    ).toEqual([
      'sessionHistoryTimelineLabelToday',
      'sessionHistoryTimelineLabelYesterday',
      'sessionHistoryTimelineLabel7days',
      'sessionHistoryTimelineLabel30days',
      'sessionHistoryTimelineLabelEarlier',
    ])
  })

  it('昨天是独立一组，不会并进今天或 7 天内', () => {
    const groups = groupSessions(
      [session('today', local(12, 14, 8)), session('yesterday', local(12, 13, 20))],
      now,
      (key) => key
    )
    expect(groups.map((group) => [group.label, group.sessions.map((item) => item.id)])).toEqual([
      ['sessionHistoryTimelineLabelToday', ['today']],
      ['sessionHistoryTimelineLabelYesterday', ['yesterday']],
    ])
  })

  it('7 天内与 30 天内的边界是第 7 天与第 30 天', () => {
    const groups = groupSessions(
      [
        session('d7', local(12, 7, 23)),
        session('d8', local(12, 6, 0)),
        session('d30', local(11, 14, 23)),
        session('d31', local(11, 13, 0)),
      ],
      now,
      (key) => key
    )
    expect(
      groups.map((group) => [group.label, group.sessions.map((item) => item.id)])
    ).toEqual([
      ['sessionHistoryTimelineLabel7days', ['d7']],
      ['sessionHistoryTimelineLabel30days', ['d8', 'd30']],
      ['sessionHistoryTimelineLabelEarlier', ['d31']],
    ])
  })

  it('相邻且同组只产出一个分组，顺序沿用传入顺序', () => {
    const groups = groupSessions(
      [session('a', local(12, 14, 10)), session('b', local(12, 14, 9)), session('c', local(12, 13, 9))],
      now,
      (key) => key
    )
    expect(groups).toHaveLength(2)
    expect(groups[0].sessions.map((item) => item.id)).toEqual(['a', 'b'])
  })

  it('未来时间（时钟偏差）仍算今天，不会出现负数组', () => {
    expect(labels([session('future', now + 3 * DAY)], now)).toEqual([
      'sessionHistoryTimelineLabelToday',
    ])
  })
})
