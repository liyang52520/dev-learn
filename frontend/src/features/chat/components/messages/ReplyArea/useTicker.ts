import { useEffect, useState } from 'react'

/** 进行中时每秒刷新，用于思考用时与搜索词轮播 */
export const useTicker = (active: boolean, interval: number) => {
  const [now, setNow] = useState(0)
  useEffect(() => {
    setNow(Date.now())
  }, [])
  useEffect(() => {
    if (!active) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(timer)
  }, [active, interval])
  return now
}
