import { useSyncExternalStore } from 'react'

/**
 * 新对话页的问候语：像官方一样按时段换开头（早上好 / 上午好 / 中午好 / 下午好 / 晚上好 / 夜深了），
 * 同一时段内还有几种说法，每次进入新对话页随机挑一句；停在页面上跨过时段边界时自动换。
 * 站点界面语言固定 zh-CN（见 services/settings.ts），所以文案直接写中文，不进 i18n 的 key 表。
 */
export type GreetingSlot = 'morning' | 'forenoon' | 'noon' | 'afternoon' | 'evening' | 'night'

/** 时段按本地时间划分：[5,9) 早上、[9,12) 上午、[12,14) 中午、[14,18) 下午、[18,23) 晚上，其余为夜深。 */
export const greetingSlot = (now: Date): GreetingSlot => {
  const hour = now.getHours()
  if (hour >= 5 && hour < 9) {
    return 'morning'
  }
  if (hour >= 9 && hour < 12) {
    return 'forenoon'
  }
  if (hour >= 12 && hour < 14) {
    return 'noon'
  }
  if (hour >= 14 && hour < 18) {
    return 'afternoon'
  }
  if (hour >= 18 && hour < 23) {
    return 'evening'
  }
  return 'night'
}

/** 每句都控制在 12 个字以内：320px 宽的屏幕上仍能与站点标记并排放下。 */
export const GREETINGS: Record<GreetingSlot, readonly string[]> = {
  morning: ['早上好，今天有什么计划？', '早上好，今天想聊些什么？', '早上好，有什么能帮你的？'],
  forenoon: ['上午好，今天想做点什么？', '上午好，今天想聊些什么？', '你好，有什么我能帮你？'],
  noon: ['中午好，今天有什么计划？', '中午好，想聊点什么？', '你好，让我们开始聊天吧'],
  afternoon: [
    '下午好，有什么能帮到你？',
    '下午好，今天想聊些什么？',
    '嗨！今天想聊些什么？',
    '今天有什么可以帮到你？',
  ],
  evening: ['晚上好，今天过得怎么样？', '晚上好，今天想聊些什么？', '欢迎回来，随时开始吧'],
  night: ['夜深了，有什么能帮到你？', '夜深了，今天想聊些什么？', '还没休息？有什么能帮你？'],
}

/** 按时段随机挑一句；传入上一句时避开它，避免连着两次看到同一句。 */
export const pickGreeting = (now: Date, previous?: string): string => {
  const candidates = GREETINGS[greetingSlot(now)]
  const pool =
    previous !== undefined && candidates.length > 1
      ? candidates.filter((item) => item !== previous)
      : candidates
  return pool[Math.floor(Math.random() * pool.length)] ?? candidates[0]
}

/**
 * 模块级状态：同一句问候在整次挂载期间保持不变（重渲染、StrictMode 双渲染都不会跳字），
 * 重新进入新对话页时重抽一次；刷新页面等同于重新进入。
 */
const listeners = new Set<() => void>()
let current = pickGreeting(new Date())
let currentSlot = greetingSlot(new Date())
let timer: ReturnType<typeof setInterval> | null = null
/** 上一次卸载的时刻：用来区分「重新进入新对话页」与 StrictMode 的同步卸载 + 重挂载。 */
let unsubscribedAt = Date.now()

/** 跨过时段边界才换句，避免每分钟都跳字。 */
const refresh = () => {
  const now = new Date()
  const slot = greetingSlot(now)
  if (slot === currentSlot) {
    return
  }
  currentSlot = slot
  current = pickGreeting(now, current)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  // 从「没有挂载」到「重新挂载」= 又进了一次新对话页，重抽一句。
  // StrictMode 会在同一帧里卸载再挂载，不能把它也算成一次进入，否则首屏文案会被换掉。
  if (listeners.size === 0 && Date.now() - unsubscribedAt > 200) {
    current = pickGreeting(new Date(), current)
    currentSlot = greetingSlot(new Date())
  }
  listeners.add(listener)
  if (listeners.size === 1) {
    timer = setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      unsubscribedAt = Date.now()
      if (timer !== null) {
        clearInterval(timer)
        timer = null
      }
      window.removeEventListener('focus', refresh)
    }
  }
}

/** 当前时段的一句问候语；跨时段自动换句并触发重新渲染。 */
export const useGreeting = (): string =>
  useSyncExternalStore(subscribe, () => current, () => current)
