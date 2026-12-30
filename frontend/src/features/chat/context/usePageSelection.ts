import { useEffect, useState } from 'react'
import { pushContext, resolveContextTarget } from './contextActions'
import { askRichContextInPage, pushRichContext, type ImageRef } from './richContext'
import { collectRangeImages } from './selectionImages'
import { useDock } from '../dock/dockState'
import { addDraftFiles } from '../services/chat/drafts'
import { fetchPageImage } from '../services/imageContext'

const CONTENT_SELECTOR = '.prose, .study-main, .review-panel'
/** 对话内划词只认消息正文，侧栏、笔记面板和输入框都不参与 */
const CONVERSATION_SELECTOR = '[data-message-id]'
const PAGE_BLOCKED_SELECTOR = '.chat-scope, input, textarea, select, [contenteditable="true"]'
const CONVERSATION_BLOCKED_SELECTOR = 'input, textarea, select, [contenteditable="true"], button'
const MAX_TEXT = 6000

export type TextAction = {
  text: string
  title: string
  url?: string
  /** 选中区域覆盖到的正文图片，点击问 AI 时随文字一起上传 */
  images: ImageRef[]
  /** 对话内划词：这条消息对应的页面/题目归属 */
  scope?: string
  top: number
  left: number
}
export type ImageAction = { src: string; alt: string; top: number; left: number }

const sourceTitle = () => {
  const heading = document.querySelector<HTMLElement>(
    '.review-question, .study-question-head h1, article h1, main h1'
  )
  const title = heading?.textContent?.trim() || document.title
  return title.split('·')[0].trim() || '页面内容'
}

/**
 * 页面内容选区与图片上的「问 AI」检测。
 * 只捕获正文区域；输入框、按钮和对话窗内部的选区保持原生行为。
 */
export const usePageSelection = ({
  scopeKey,
  resetKey,
  conversation,
  scopeKeyForMessage,
}: {
  scopeKey?: string
  resetKey?: string
  conversation: boolean
  scopeKeyForMessage?: (messageId: string) => string | undefined
}) => {
  const [textAction, setTextAction] = useState<TextAction | null>(null)
  const [imageAction, setImageAction] = useState<ImageAction | null>(null)

  // 换页或同页换内容（如复习页换题）后，上一次的选区和悬浮「问 AI」都已失效
  useEffect(() => {
    setTextAction(null)
    setImageAction(null)
  }, [resetKey, scopeKey])

  useEffect(() => {
    const contentSelector = conversation ? CONVERSATION_SELECTOR : CONTENT_SELECTOR
    const blockedSelector = conversation
      ? CONVERSATION_BLOCKED_SELECTOR
      : PAGE_BLOCKED_SELECTOR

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
      if (!element || element.closest(blockedSelector)) {
        setTextAction(null)
        return
      }
      if (!element.closest(contentSelector)) {
        setTextAction(null)
        return
      }
      const range = selection.getRangeAt(0)
      const rect = range.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {
        setTextAction(null)
        return
      }
      const top =
        rect.bottom + 48 > window.innerHeight ? Math.max(8, rect.top - 40) : rect.bottom + 8
      const left = Math.min(Math.max(rect.left + rect.width / 2, 74), window.innerWidth - 74)
      let scope: string | undefined
      if (conversation) {
        const messageId = element.closest('[data-message-id]')?.getAttribute('data-message-id')
        scope = messageId ? scopeKeyForMessage?.(messageId) : undefined
        if (!scope) {
          setTextAction(null)
          return
        }
      }
      setTextAction({
        text: text.slice(0, MAX_TEXT),
        title: conversation ? '对话内容' : sourceTitle(),
        url: conversation
          ? undefined
          : `${window.location.pathname}${window.location.search}`,
        images: collectRangeImages(range, conversation),
        scope,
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
      if (!conversation && target?.closest('.chat-scope')) {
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
      if (conversation || !(target instanceof HTMLImageElement)) {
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
  }, [conversation, scopeKeyForMessage])

  const askText = () => {
    if (!textAction) {
      return
    }
    const action = textAction
    const source = {
      kind: 'text' as const,
      title: action.title,
      text: action.text,
      url: action.url,
      images: action.images,
    }
    if (conversation) {
      if (action.scope) {
        void askRichContextInPage(source, action.scope)
      }
    } else {
      void pushRichContext(source, scopeKey)
    }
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

  return { textAction, imageAction, askText, askImage }
}
