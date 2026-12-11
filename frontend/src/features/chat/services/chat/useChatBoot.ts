import { useEffect } from 'react'

import { closeSearchPanel } from '../../components/search/searchPanelState'
import { closeMobileSider } from '../../components/sider/mobileSiderState'
import { showToast } from '../../components/base/toastState'
import { onUploadNotice } from '../attachments'
import { bindChatPersistence, useChatStore } from './store'
import { stopReadAloud } from '../speech/readAloud'

/**
 * 对话的三个入口（`/chat` 全页、页面内悬浮窗、伪装学习页）共用的会话状态。
 *
 * 这里只读 store、只返回布尔与对象引用，不产出任何 DOM。
 * 三个入口的 JSX 仍然各自持有——伪装页的 `official` 侧栏、`mark="brand"` 欢迎页、
 * 自己的加载文案都是显式外观参数，不进入这一层。
 */
export const useChatBoot = () => {
  const ready = useChatStore((state) => state.ready)
  const initError = useChatStore((state) => state.initError)
  const activeId = useChatStore((state) => state.activeId)
  const session = useChatStore((state) =>
    state.activeId !== null && Object.hasOwn(state.sessionCache, state.activeId)
      ? state.sessionCache[state.activeId]
      : undefined
  )
  const streaming = useChatStore((state) =>
    state.activeId === null ? false : Object.hasOwn(state.streaming, state.activeId)
  )
  const sessionLoadError = useChatStore((state) =>
    state.activeId === null ? false : state.sessionLoadErrors[state.activeId] === true
  )
  const saveError = useChatStore((state) =>
    Object.values(state.sessionSaveErrors).some(Boolean)
  )
  const importingHistory = useChatStore((state) => state.importingHistory)
  const summaryTitle = useChatStore((state) =>
    state.activeId === null
      ? undefined
      : state.sessions.find((item) => item.id === state.activeId)?.title
  )

  return {
    ready,
    initError,
    activeId,
    session,
    streaming,
    sessionLoadError,
    saveError,
    importingHistory,
    summaryTitle,
    /** 加载态：还没读完会话列表，或当前会话详情还没到位。 */
    loading: !ready || (activeId !== null && !session),
    /** 加载失败：列表失败优先，其次是当前会话详情失败。 */
    loadFailed: !ready ? initError : sessionLoadError,
  }
}

type GlobalEffectOptions = {
  /** ⌘K / Ctrl+K 打开会话搜索；三个入口都要，漏掉就会有入口按了没反应。 */
  onSearchShortcut?: () => void
}

/**
 * 对话的三个入口共用的副作用。
 *
 * 这些是纯粹的机制（持久化、换会话时清理旧面板、快捷键），改这里不会影响任何
 * 入口的渲染结果。伪装页的外观差异不在这一层，所以统一它是安全的。
 */
export const useChatGlobalEffects = (
  activeId: string | null,
  isMobile: boolean,
  options: GlobalEffectOptions = {}
) => {
  const { onSearchShortcut } = options

  useEffect(bindChatPersistence, [])
  // 附件超限时只在上传按钮上显示「失败」，具体原因用 toast 说明
  useEffect(() => onUploadNotice(showToast), [])
  // 搜索结果面板只属于当前会话
  useEffect(closeSearchPanel, [activeId])
  // 切换会话时停止朗读
  useEffect(stopReadAloud, [activeId])
  // 移动端选中会话、切换布局后收起抽屉
  useEffect(closeMobileSider, [activeId, isMobile])

  useEffect(() => {
    if (!onSearchShortcut) {
      return
    }
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
        return
      }
      event.preventDefault()
      onSearchShortcut()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onSearchShortcut])
}
