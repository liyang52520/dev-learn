import { useEffect } from 'react'

import { newChat, selectSession, useChatStore } from './store'

/**
 * 会话地址：`<基路径>` 是新建对话，`<基路径>/<会话 id>` 是打开某段对话。
 * `/chat` 与伪装页共用这套规则，区别只在谁改写地址：站点走 react-router，伪装页直接用 History API。
 * 调用方传入的 `base`、`path` 与改写函数必须用同一种坐标系（站内路由是 basename 之后的路径，伪装页是完整路径）。
 */
export type SessionAddress = {
  base: string
  /** 当前地址路径，随前进/后退变化 */
  path: string
  /** 读浏览器里此刻的真实路径，用来判断地址是否已经跟上会话 */
  readPath: () => string
  push: (to: string) => void
  replace: (to: string) => void
}

/** 只认 `基路径/<id>` 这一层；基路径本身与更深的路由都算新建对话。 */
export const readSessionId = (path: string, base: string): string | null => {
  const prefix = `${base}/`
  if (!path.startsWith(prefix)) {
    return null
  }
  const rest = path.slice(prefix.length).replace(/\/+$/, '')
  if (!rest || rest.includes('/')) {
    return null
  }
  try {
    return decodeURIComponent(rest)
  } catch {
    return null
  }
}

/** 去掉部署子路径：站内路由（basename）与绝对路径两种写法互相转换时都要用。 */
export const sitePath = (pathname: string) => {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
  const rest = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname
  return rest.replace(/\/+$/, '') || '/'
}

/** 部署子路径下的绝对基路径，给不经过路由的入口（伪装页）用。 */
export const absoluteBase = (segment: string) =>
  `${import.meta.env.BASE_URL}${segment}`.replace(/\/+$/, '')

export const sessionPath = (base: string, id: string | null) =>
  id === null ? base : `${base}/${encodeURIComponent(id)}`

/**
 * 让会话与地址双向同步：地址是入口，打开哪段对话由地址决定；
 * 切换会话、新建对话、删掉当前会话都会改写地址，刷新与前进后退因此天然可用。
 * 两个方向各用一个 effect：地址变化只改会话，会话变化只改地址，互不覆盖。
 */
export const useSessionRoute = ({ base, path, readPath, push, replace }: SessionAddress) => {
  const ready = useChatStore((state) => state.ready)
  const activeId = useChatStore((state) => state.activeId)

  // 地址 → 会话：按地址打开；地址不规范或会话已不存在时退回新建对话，不停在死链接上
  useEffect(() => {
    if (!ready) {
      return
    }
    const id = readSessionId(path, base)
    if (id === null) {
      // 地址就是新建对话：后退回来、点顶栏入口都算开新对话
      if (path !== base) {
        replace(base)
      } else if (useChatStore.getState().activeId !== null) {
        newChat()
      }
      return
    }
    const state = useChatStore.getState()
    if (state.activeId === id) {
      return
    }
    if (state.sessions.some((item) => item.id === id)) {
      selectSession(id)
    } else {
      replace(base)
    }
  }, [ready, path, base, replace])

  // 会话 → 地址：与浏览器里的真实地址比，不用这一轮的 path（它可能还停在上一页）
  useEffect(() => {
    if (!ready) {
      return
    }
    const state = useChatStore.getState()
    const live = state.activeId
    const urlId = readSessionId(readPath(), base)
    if (urlId === live) {
      return
    }
    // 地址里的会话已经不存在（删掉了、或是死链接）时原地替换，别把坏地址留在历史里
    const known = urlId !== null && state.sessions.some((item) => item.id === urlId)
    if (live === null && !known) {
      replace(base)
      return
    }
    push(sessionPath(base, live))
  }, [ready, activeId, base, push, replace, readPath])
}
