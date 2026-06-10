import { create } from 'zustand'

export type ClashStatus = 'new' | 'active' | 'reviewed' | 'approved'
export type ClashSeverity = 'hard' | 'soft'

export interface ClashResult {
  id: string
  elementA: { modelId: string; elementId: number; name: string }
  elementB: { modelId: string; elementId: number; name: string }
  point: [number, number, number]
  severity: ClashSeverity
  status: ClashStatus
}

interface ClashState {
  clashes: ClashResult[]
  selectedClashId: string | null
  isRunning: boolean
  setClashes: (clashes: ClashResult[]) => void
  setSelectedClash: (id: string | null) => void
  updateClashStatus: (id: string, status: ClashStatus) => void
  setRunning: (v: boolean) => void
  clearClashes: () => void
}

export const useClashStore = create<ClashState>((set) => ({
  clashes: [],
  selectedClashId: null,
  isRunning: false,

  setClashes: (clashes) => set({ clashes }),
  setSelectedClash: (id) => set({ selectedClashId: id }),
  updateClashStatus: (id, status) =>
    set((state) => ({
      clashes: state.clashes.map((c) => (c.id === id ? { ...c, status } : c)),
    })),
  setRunning: (v) => set({ isRunning: v }),
  clearClashes: () => set({ clashes: [], selectedClashId: null }),
}))
