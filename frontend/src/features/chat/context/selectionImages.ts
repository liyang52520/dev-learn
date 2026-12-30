import { MAX_IMAGES, type ImageRef } from './richContext'

const CONTENT_SELECTOR = '.prose, .study-main, .review-panel'
const CONVERSATION_SELECTOR = '[data-message-id]'
const MIN_WIDTH = 120
const MIN_HEIGHT = 80

/**
 * 收集选区覆盖到的正文图片（按文档顺序、按地址去重）。
 * 懒加载图片即使没解码也按 src 收集；尺寸未知时不按装饰图过滤。
 */
export const collectRangeImages = (range: Range, conversation: boolean): ImageRef[] => {
  const start = range.startContainer
  const element = start instanceof Element ? start : start.parentElement
  const root = element?.closest(conversation ? CONVERSATION_SELECTOR : CONTENT_SELECTOR)
  if (!root) {
    return []
  }
  const images: ImageRef[] = []
  const seen = new Set<string>()
  for (const img of root.querySelectorAll<HTMLImageElement>('img')) {
    if (img.closest('.chat-scope, button, [data-chat-ask]')) {
      continue
    }
    if (!range.intersectsNode(img)) {
      continue
    }
    const src = img.currentSrc || img.src
    if (!src || seen.has(src)) {
      continue
    }
    const width = img.naturalWidth || img.width
    const height = img.naturalHeight || img.height
    if ((width > 0 && width < MIN_WIDTH) || (height > 0 && height < MIN_HEIGHT)) {
      continue
    }
    seen.add(src)
    images.push({ src, alt: img.alt || '图片' })
    if (images.length >= MAX_IMAGES) {
      break
    }
  }
  return images
}
