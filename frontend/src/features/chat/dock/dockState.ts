import { create } from 'zustand'

type DockState = {
  open: boolean
  openDock: () => void
  closeDock: () => void
  toggleDock: () => void
}

export const useDock = create<DockState>((set) => ({
  open: false,
  openDock: () => set({ open: true }),
  closeDock: () => set({ open: false }),
  toggleDock: () => set((state) => ({ open: !state.open })),
}))
