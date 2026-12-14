import { useEffect, useMemo, useState } from 'react'
import { useTranslate } from '../../i18n/index'
import { groupSessions } from '../../services/chat/sessionGroups'
import type { SessionSummary } from '../../services/chat/types'

/** 会话按「今天/昨天/7 天内/30 天内/更早」分组；跨天或窗口重新聚焦时刷新。 */
export const useSessionGroups = (sessions: SessionSummary[]) => {
  const t = useTranslate()
  const [now, setNow] = useState(Date.now)
  const groups = useMemo(() => groupSessions(sessions, now, t), [sessions, now, t])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      clearTimeout(timer)
      const time = Date.now()
      setNow(time)
      const midnight = new Date(time).setHours(24, 0, 0, 0)
      timer = setTimeout(refresh, midnight - time)
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }
    refresh()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return groups
}
