import { useDock } from '../dock/dockState'
import { addDraftContext, addDraftFiles, getDraft, type DraftContext } from '../services/chat/drafts'
import { fetchPageImage } from '../services/imageContext'
import { resolveContextTarget } from './contextActions'

/** 整篇引用的全文上限与图片张数上限，超出部分截断或忽略。 */
export const MAX_FULL_TEXT = 60000
export const MAX_IMAGES = 12

export type ImageRef = { src: string; alt: string }

/** 一条完整引用：文字卡片 + 随消息上传的图片附件。 */
export type RichSource = {
  kind: 'text' | 'question' | 'article'
  title: string
  text: string
  url?: string
  /** 整篇引用的去重键；划词引用不设置 */
  sourceKey?: string
  images?: ImageRef[]
}

const collectImages = (images: ImageRef[] = []): ImageRef[] => {
  const unique: ImageRef[] = []
  const seen = new Set<string>()
  for (const image of images) {
    if (!image.src || seen.has(image.src)) {
      continue
    }
    seen.add(image.src)
    unique.push(image)
    if (unique.length >= MAX_IMAGES) {
      break
    }
  }
  return unique
}

/** 抓图成功返回 File，失败返回带地址的说明，之后降级成文字附在引用末尾。 */
const fetchImages = (images: ImageRef[]) =>
  Promise.all(
    images.map(async (image) => {
      try {
        return await fetchPageImage(image.src, image.alt || '图片')
      } catch {
        return `${image.alt || '图片'}：${image.src}`
      }
    })
  )

const composeText = (text: string, attached: number, failed: string[]) => {
  const trimmed = text.trim()
  const body =
    trimmed.length > MAX_FULL_TEXT
      ? `${trimmed.slice(0, MAX_FULL_TEXT)}\n\n（内容过长，已截断，仅保留前面部分）`
      : trimmed
  const notes: string[] = []
  if (attached > 0) {
    notes.push(`（本条引用包含 ${attached} 张图片，已按原文顺序作为附件上传）`)
  }
  if (failed.length > 0) {
    notes.push(...failed.map((item) => `图片（未能上传）：${item}`))
  }
  return notes.length > 0 ? `${body}\n\n${notes.join('\n')}` : body
}

const addRichContext = async (
  source: RichSource,
  scope: string | undefined,
  openDock: boolean
) => {
  const target = await resolveContextTarget(scope)
  if (
    source.sourceKey &&
    getDraft(target).contexts.some((item) => item.sourceKey === source.sourceKey)
  ) {
    if (openDock) {
      useDock.getState().openDock()
    }
    return
  }
  const pending = collectImages(source.images)
  const results = pending.length > 0 ? await fetchImages(pending) : []
  const files = results.filter((item): item is File => item instanceof File)
  const failed = results.filter((item): item is string => typeof item === 'string')
  let attached = 0
  if (files.length > 0) {
    const error = addDraftFiles(target, files)
    if (error) {
      failed.push(...files.map((file) => `${file.name}（附件未能加入草稿）`))
    } else {
      attached = files.length
    }
  }
  const context: Omit<DraftContext, 'id'> = {
    kind: source.kind,
    title: source.title,
    text: composeText(source.text, attached, failed),
    url: source.url,
    sourceKey: source.sourceKey,
  }
  addDraftContext(target, context)
  if (openDock) {
    useDock.getState().openDock()
  }
}

/** 普通页面的整篇引用：图文一起进目标会话草稿并打开悬浮窗。 */
export const pushRichContext = (source: RichSource, scope?: string) =>
  addRichContext(source, scope, true)

/** 对话内/伪装学习页的引用：不开悬浮窗，直接进当前题目的对话草稿。 */
export const askRichContextInPage = (source: RichSource, scope?: string) =>
  addRichContext(source, scope, false)
