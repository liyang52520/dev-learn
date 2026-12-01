import { create } from 'zustand'
import type { ReactNode } from 'react'
import type { Source } from '../../services/chat/view'

/** 右侧「搜索结果」面板：同一入口再次点击收起，换入口时替换内容 */
type SearchPanelState = {
  /** 打开面板的入口，用于判断再次点击是否收起 */
  entry: string | null
  sources: Source[]
  /** 学习笔记等自定义内容；为空时渲染 sources */
  content: ReactNode | null
}

export const useSearchPanel = create<SearchPanelState>(() => ({
  entry: null,
  sources: [],
  content: null,
}))

export const toggleSearchPanel = (entry: string, sources: Source[], content?: ReactNode) =>
  useSearchPanel.setState((state) =>
    state.entry === entry
      ? { entry: null, sources: [], content: null }
      : { entry, sources, content: content ?? null }
  )

/** 自定义内容（学习笔记）直接替换搜索来源列表 */
export const openSearchPanel = (entry: string, content: ReactNode) =>
  useSearchPanel.setState((state) =>
    state.entry === entry
      ? { entry: null, sources: [], content: null }
      : { entry, sources: [], content }
  )

export const closeSearchPanel = () =>
  useSearchPanel.setState({ entry: null, sources: [], content: null })
