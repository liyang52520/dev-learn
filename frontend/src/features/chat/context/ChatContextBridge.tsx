import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { addDraftFiles } from '../services/chat/drafts'
import { fetchPageImage } from '../services/imageContext'
import { useDock } from '../dock/dockState'
import { pushContext, resolveContextTarget } from './contextActions'
import styles from './ChatContextBridge.module.css'

const CONTENT_SELECTOR = '.prose, .study-main, .review-panel'
const MAX_TEXT = 6000

type TextAction = { text: string; title: string; url: string; top: number; left: number }
type ImageAction = { src: string; alt: string; top: number; left: number }

const sourceTitle = () => {
  const heading = document.querySelector<HTMLElement>(
    '.review-question, .study-question-head h1, article h1, main h1'
  )
  const title = heading?.textContent?.trim() || document.title
  return title.split('·')[0].trim() || '页面内容'
}

const Spark = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M8 1.8l1.3 3.5 3.5 1.3-3.5 1.3L8 11.4 6.7 7.9 3.2 6.6l3.5-1.3L8 1.8Z"
      fill="currentColor"
    />
    <path d="M12.6 10.6l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z" fill="currentColor" />
  </svg>
)

/**
 * 页面内容选区与图片上的「问 AI」入口。
 * 只捕获正文区域；输入框、按钮和对话窗内部的选区保持原生行为。
 */
export const ChatContextBridge = ({ scopeKey }: { scopeKey?: string } = {}) => {
  const location = useLocation()
  const [textAction, setTextAction] = useState<TextAction | null>(null)
  const [imageAction, setImageAction] = useState<ImageAction | null>(null)

  // 换页或同页换内容（如复习页换题）后，上一次的选区和悬浮「问 AI」都已失效
  useEffect(() => {
    setTextAction(null)
    setImageAction(null)
  }, [location.key, scopeKey])

  useEffect(() => {
    const clear = () => {
      setTextAction(null)
      setImageAction(null)
    }

    const updateSelection = () => {
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        setTextAction(null)
        return
      }
      const text = selection.toString().trim()
      if (text.length < 2) {
        setTextAction(null)
        return
      }
      const anchor = selection.anchorNode
      const element = anchor instanceof Element ? anchor : anchor?.parentElement
      if (
        !element ||
        element.closest('.chat-scope, input, textarea, select, [contenteditable="true"]')
      ) {
        setTextAction(null)
        return
      }
      if (!element.closest(CONTENT_SELECTOR)) {
        setTextAction(null)
        return
      }
      const rect = selection.getRangeAt(0).getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {
        setTextAction(null)
        return
      }
      const top =
        rect.bottom + 48 > window.innerHeight ? Math.max(8, rect.top - 40) : rect.bottom + 8
      const left = Math.min(Math.max(rect.left + rect.width / 2, 74), window.innerWidth - 74)
      setTextAction({
        text: text.slice(0, MAX_TEXT),
        title: sourceTitle(),
        url: `${window.location.pathname}${window.location.search}`,
        top,
        left,
      })
      setImageAction(null)
    }

    let timer = 0

    const onSelectionChange = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(updateSelection, 120)
    }

    const onMouseUp = (event: MouseEvent) => {
      const target = event.target as Element | null
      if (target?.closest('.chat-scope')) {
        return
      }
      window.setTimeout(updateSelection, 0)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clear()
      }
    }

    const onMouseOver = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof HTMLImageElement)) {
        return
      }
      if (
        target.closest('.chat-scope') ||
        !target.closest(CONTENT_SELECTOR) ||
        target.naturalWidth < 120 ||
        target.naturalHeight < 80
      ) {
        return
      }
      const rect = target.getBoundingClientRect()
      setImageAction({
        src: target.currentSrc || target.src,
        alt: target.alt || '图片',
        top: Math.max(8, rect.top + 8),
        left: Math.max(8, Math.min(rect.right - 84, window.innerWidth - 92)),
      })
    }

    const onMouseOut = (event: MouseEvent) => {
      const target = event.target
      const related = event.relatedTarget
      if (
        target instanceof HTMLImageElement &&
        !target.contains(related as Node) &&
        !(related instanceof Element && related.closest('[data-chat-ask]'))
      ) {
        setImageAction(null)
      }
    }

    document.addEventListener('selectionchange', onSelectionChange)
    document.addEventListener('mouseup', onMouseUp)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mouseover', onMouseOver)
    document.addEventListener('mouseout', onMouseOut)
    document.addEventListener('scroll', clear, true)
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange)
      document.removeEventListener('mouseup', onMouseUp)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mouseover', onMouseOver)
      document.removeEventListener('mouseout', onMouseOut)
      document.removeEventListener('scroll', clear, true)
      window.clearTimeout(timer)
    }
  }, [])

  const askText = () => {
    if (!textAction) {
      return
    }
    void pushContext(
      {
        kind: 'text',
        title: textAction.title,
        text: textAction.text,
        url: textAction.url,
      },
      scopeKey
    )
    setTextAction(null)
    window.getSelection()?.removeAllRanges()
  }

  const askImage = async () => {
    if (!imageAction) {
      return
    }
    const action = imageAction
    setImageAction(null)
    try {
      const file = await fetchPageImage(action.src, action.alt)
      const target = await resolveContextTarget(scopeKey)
      const error = addDraftFiles(target, [file])
      if (error) {
        void pushContext(
          {
            kind: 'image',
            title: action.alt,
            text: `图片地址：${action.src}`,
            url: action.src,
          },
          scopeKey
        )
      }
      useDock.getState().openDock()
    } catch {
      void pushContext(
        {
          kind: 'image',
          title: action.alt,
          text: `图片地址：${action.src}`,
          url: action.src,
        },
        scopeKey
      )
    }
  }

  return (
    <>
      {textAction ? (
        <div
          className={styles.toolbar}
          style={{ top: textAction.top, left: textAction.left }}
          onPointerDown={(event) => event.preventDefault()}
        >
          <button type="button" className={styles.ask} onClick={askText}>
            <Spark />
            问 AI
          </button>
        </div>
      ) : null}
      {imageAction ? (
        <button
          type="button"
          className={styles.imageAsk}
          data-chat-ask
          style={{ top: imageAction.top, left: imageAction.left }}
          onPointerDown={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void askImage()
          }}
        >
          <Spark />
          问 AI
        </button>
      ) : null}
    </>
  )
}
