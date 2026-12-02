import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useIsMobile } from '../app/viewport'

const RECT_KEY = 'chat:dock-rect'
const MIN_WIDTH = 340
const MIN_HEIGHT = 420

export type Rect = { x: number; y: number; w: number; h: number }

const defaultRect = (): Rect => {
  const w = Math.min(420, window.innerWidth - 32)
  const h = Math.min(660, window.innerHeight - 120)
  return { x: window.innerWidth - w - 24, y: window.innerHeight - h - 24, w, h }
}

const loadRect = (): Rect => {
  const fallback = defaultRect()
  try {
    const stored = JSON.parse(localStorage.getItem(RECT_KEY) ?? 'null') as Partial<Rect> | null
    if (!stored || typeof stored.x !== 'number' || typeof stored.y !== 'number') {
      return fallback
    }
    const w = Math.max(MIN_WIDTH, Math.min(Number(stored.w) || fallback.w, window.innerWidth - 16))
    const h = Math.max(
      MIN_HEIGHT,
      Math.min(Number(stored.h) || fallback.h, window.innerHeight - 16)
    )
    return {
      w,
      h,
      x: Math.max(8, Math.min(Number(stored.x), window.innerWidth - w - 8)),
      y: Math.max(8, Math.min(Number(stored.y), window.innerHeight - h - 8)),
    }
  } catch {
    return fallback
  }
}

/** 悬浮窗位置与尺寸：可拖动移动、右下角缩放，桌面端持久化到 localStorage。 */
export const useDockRect = () => {
  const isMobile = useIsMobile()
  const [rect, setRect] = useState<Rect | null>(null)
  const rectRef = useRef<Rect | null>(null)
  const dragRef = useRef<{
    mode: 'move' | 'resize'
    startX: number
    startY: number
    rect: Rect
  } | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const next = loadRect()
    rectRef.current = next
    setRect(next)
  }, [])

  const finishDrag = useCallback(() => {
    setDragging(false)
    dragRef.current = null
    if (rectRef.current) {
      localStorage.setItem(RECT_KEY, JSON.stringify(rectRef.current))
    }
  }, [])

  useEffect(() => {
    if (!dragging) {
      return
    }
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag) {
        return
      }
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      let next: Rect
      if (drag.mode === 'move') {
        next = {
          ...drag.rect,
          x: Math.max(8, Math.min(drag.rect.x + dx, window.innerWidth - drag.rect.w - 8)),
          y: Math.max(8, Math.min(drag.rect.y + dy, window.innerHeight - drag.rect.h - 8)),
        }
      } else {
        const w = Math.max(MIN_WIDTH, Math.min(drag.rect.w - dx, window.innerWidth - drag.rect.x - 8))
        const h = Math.max(MIN_HEIGHT, Math.min(drag.rect.h - dy, window.innerHeight - drag.rect.y - 8))
        next = {
          x: drag.rect.x + drag.rect.w - w,
          y: drag.rect.y + drag.rect.h - h,
          w,
          h,
        }
      }
      rectRef.current = next
      setRect(next)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', finishDrag)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
    }
  }, [dragging, finishDrag])

  const startDrag = (mode: 'move' | 'resize', event: ReactPointerEvent<HTMLElement>) => {
    if (isMobile || !rect) {
      return
    }
    event.preventDefault()
    dragRef.current = { mode, startX: event.clientX, startY: event.clientY, rect }
    setDragging(true)
  }

  return { rect, dragging, isMobile, startDrag }
}
