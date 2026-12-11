import { useSettings } from '../services/settings'
import { zh } from './zh'

export type TranslationKey = keyof typeof zh
export type TranslationParams = Record<string, string | number>
export type TranslationMessage = { key: TranslationKey; params?: TranslationParams }
/** 带文字链接的提示：link 跟在正文后，在新窗口打开；type 为 error 时前面带错误图标 */
export type LinkedMessage = TranslationMessage & {
  type?: 'error'
  link?: { key: TranslationKey; href: string }
}

export const isTranslationKey = (key: unknown): key is TranslationKey =>
  typeof key === 'string' && Object.hasOwn(zh, key)

/**
 * 界面语言固定为中文：站点内容只有中文，聊天界面不再提供语言切换，
 * `initialLocale()` 恒返回 `'zh-CN'`。因此这里只保留一份文案表——
 * 原先的 `en.ts`（172 条）永远不会被读取，已删除。
 */
const translateWith =
  (key: TranslationKey, params?: TranslationParams): string =>
    zh[key].replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = params?.[name]
      return typeof value === 'string' || typeof value === 'number' ? String(value) : placeholder
    })

const translators = {
  'zh-CN': translateWith,
  // `Locale` 类型仍保留 'en-US'（设置结构未变），但落到中文表，不会取到 undefined。
  'en-US': translateWith,
}

/** 组件订阅语言变化；普通函数在调用时读取当前语言。 */
export const useTranslate = () => useSettings((state) => translators[state.locale])

export const translate = (key: TranslationKey, params?: TranslationParams): string =>
  translators[useSettings.getState().locale](key, params)
