import clsx from 'clsx'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useTranslate } from '../../i18n/index'
import { useSearchPanel } from '../search/searchPanelState'
import styles from './MessageNav.module.css'

export type MessageNavItem = { id: string; title: string }

/** 点击后锁住滚动判定，避免平滑滚动过程把高亮改回上一项 */
const LOCK_MS = 1000

/**
 * 右侧问题快速跳转：只列用户提问，收起时是一列小横线，悬浮展开成标题面板。
 * 与 DeepSeek 官方一致，两条以上提问才出现。
 */
export const MessageNav = ({
  items,
  scrollRef,
  isMobile,
}: {
  items: MessageNavItem[]
  scrollRef: RefObject<HTMLDivElement | null>
  isMobile: boolean
}) => {
  const t = useTranslate()
  const panelOpen = useSearchPanel((state) => state.entry !== null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const lockRef = useRef(0)
  const itemsRef = useRef(items)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  // 高亮项跑出列表可视区（新提问不断追加）时，把列表滚到能看见它的位置
  const setActiveIndex = useCallback((index: number) => {
    setActive(index)
    const list = listRef.current
    const item = list?.children[index] as HTMLElement | undefined
    if (!list || !item) {
      return
    }
    const listRect = list.getBoundingClientRect()
    const rect = item.getBoundingClientRect()
    if (rect.top < listRect.top) {
      list.scrollTop -= listRect.top - rect.top
    } else if (rect.bottom > listRect.bottom) {
      list.scrollTop += rect.bottom - listRect.bottom
    }
  }, [])

  // 以视口中线为判定线：滚动经过下一条提问时才切换高亮
  const updateActive = useCallback(() => {
    const scroll = scrollRef.current
    const current = itemsRef.current
    if (!scroll || !current.length || Date.now() < lockRef.current) {
      return
    }
    const line = scroll.getBoundingClientRect().top + scroll.clientHeight * 0.5
    let index = 0
    current.forEach((item, i) => {
      const element = scroll.querySelector<HTMLElement>(
        `[data-message-id="${CSS.escape(item.id)}"]`
      )
      if (element && element.getBoundingClientRect().top <= line) {
        index = i
      }
    })
    setActiveIndex(index)
  }, [scrollRef, setActiveIndex])

  useEffect(() => {
    const scroll = scrollRef.current
    if (!scroll) {
      return
    }
    let ticking = false
    const onScroll = () => {
      if (ticking) {
        return
      }
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        updateActive()
      })
    }
    scroll.addEventListener('scroll', onScroll, { passive: true })
    return () => scroll.removeEventListener('scroll', onScroll)
  }, [scrollRef, isMobile, updateActive])

  const count = items.length
  useEffect(() => {
    const frame = requestAnimationFrame(updateActive)
    return () => cancelAnimationFrame(frame)
  }, [count, updateActive])

  const jump = useCallback(
    (item: MessageNavItem, index: number) => {
      const element = scrollRef.current?.querySelector<HTMLElement>(
        `[data-message-id="${CSS.escape(item.id)}"]`
      )
      if (!element) {
        return
      }
      lockRef.current = Date.now() + LOCK_MS
      setActiveIndex(index)
      element.scrollIntoView({ block: 'center', behavior: 'smooth' })
    },
    [scrollRef, setActiveIndex]
  )

  if (items.length < 2 || panelOpen) {
    return null
  }

  return createPortal(
    <div
      className={clsx(styles.nav, open && styles.open)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false)
        }
      }}
    >
      <div className={styles.bg} />
      <div className={styles.panel}>
        <div ref={listRef} className={styles.list}>
          {items.map((item, index) => (
            <div
              key={item.id}
              className={clsx(styles.item, index === active && styles.active)}
              role="button"
              tabIndex={0}
              aria-label={item.title ? `${t('jumpToMessage')}：${item.title}` : t('jumpToMessage')}
              onClick={() => jump(item, index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  jump(item, index)
                }
              }}
            >
              <div className={styles.title}>{item.title}</div>
              <div className={styles.dash}>
                <i />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
}
