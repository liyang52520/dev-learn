import { translate } from '../../i18n/index'
import type { TranslationKey } from '../../i18n/index'
import type { SessionSummary } from './types'

const DAY = 86_400_000

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0)

/** 按本地日历天算差；用整点相减再四舍五入，跨夏令时也不会错一天 */
const dayDiff = (time: number, now: number) =>
  Math.round((startOfDay(now) - startOfDay(time)) / DAY)

/** 官方侧栏的分组：今天 / 昨天 / 7 天内 / 30 天内 / 更早，只显示有会话的组 */
const labelKey = (diff: number): TranslationKey => {
  if (diff <= 0) {
    return 'sessionHistoryTimelineLabelToday'
  }
  if (diff === 1) {
    return 'sessionHistoryTimelineLabelYesterday'
  }
  if (diff <= 7) {
    return 'sessionHistoryTimelineLabel7days'
  }
  if (diff <= 30) {
    return 'sessionHistoryTimelineLabel30days'
  }
  return 'sessionHistoryTimelineLabelEarlier'
}

export const groupSessions = (sessions: SessionSummary[], now: number, t = translate) => {
  const groups: { key: string; label: string; sessions: SessionSummary[] }[] = []
  for (const session of sessions) {
    const key = labelKey(dayDiff(session.updatedAt, now))
    const last = groups.at(-1)
    if (last?.key === key) {
      last.sessions.push(session)
    } else {
      groups.push({ key, label: t(key), sessions: [session] })
    }
  }
  return groups
}
