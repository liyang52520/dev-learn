import { create } from 'zustand'

type DockState = {
  open: boolean
  /** 本轮页面会话里是否用过悬浮对话：用过之后即使默认入口关闭，也要保留右下角按钮 */
  activated: boolean
  openDock: () => void
  closeDock: () => void
  toggleDock: () => void
  /** 切换页面时清掉「用过」标记，让默认关闭的入口重新隐藏 */
  resetActivation: () => void
}

export const useDock = create<DockState>((set) => ({
  open: false,
  activated: false,
  openDock: () => set({ open: true, activated: true }),
  closeDock: () => set({ open: false }),
  toggleDock: () => set((state) => ({ open: !state.open, activated: true })),
  resetActivation: () => set({ activated: false }),
}))
