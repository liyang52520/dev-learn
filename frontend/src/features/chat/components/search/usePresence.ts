import { useEffect, useState } from 'react'

/** 与 CSS 里的 --ds-transition-duration-slow 保持一致 */
export const PANEL_EXIT_MS = 300

const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  (Array.isArray(value) && value.length === 0)

/**
 * 收起动画期间保留节点：`mounted` 为假时不再渲染，`open` 控制展开样式。
 * 展开时先挂载、等两帧再加 `open`，否则初始收起样式不会产生过渡。
 */
export const usePresence = (visible: boolean, exitMs = PANEL_EXIT_MS) => {
  const [mounted, setMounted] = useState(visible)
  const [open, setOpen] = useState(visible)

  useEffect(() => {
    if (visible) {
      setMounted(true)
      let inner = 0
      const outer = window.requestAnimationFrame(() => {
        inner = window.requestAnimationFrame(() => setOpen(true))
      })
      return () => {
        window.cancelAnimationFrame(outer)
        window.cancelAnimationFrame(inner)
      }
    }
    setOpen(false)
    const timer = window.setTimeout(() => setMounted(false), exitMs)
    return () => window.clearTimeout(timer)
  }, [visible, exitMs])

  return { mounted, open }
}

/** 收起动画期间沿用最后一次的内容，避免面板先一步被清空 */
export const useLastContent = <T,>(value: T) => {
  const [last, setLast] = useState<T>(value)

  useEffect(() => {
    if (!isEmpty(value)) {
      setLast(value)
    }
  }, [value])

  return isEmpty(value) ? last : value
}
