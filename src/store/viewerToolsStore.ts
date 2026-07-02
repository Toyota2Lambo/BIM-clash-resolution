import { create } from 'zustand'

export type ActiveTool = 'orbit' | 'measure' | 'section-x' | 'section-y' | 'section-z'

interface SectionPlane {
  axis: 'x' | 'y' | 'z'
  position: number // 0..1 normalised
  enabled: boolean
}

interface ViewerToolsState {
  activeTool: ActiveTool
  sections: Record<'x' | 'y' | 'z', SectionPlane>
  measurePoints: Array<[number, number, number]>
  measureDistance: number | null
  setActiveTool: (tool: ActiveTool) => void
  setSectionEnabled: (axis: 'x' | 'y' | 'z', enabled: boolean) => void
  setSectionPosition: (axis: 'x' | 'y' | 'z', position: number) => void
  addMeasurePoint: (pt: [number, number, number]) => void
  clearMeasure: () => void
}

export const useViewerToolsStore = create<ViewerToolsState>((set, get) => ({
  activeTool: 'orbit',
  sections: {
    x: { axis: 'x', position: 0.5, enabled: false },
    y: { axis: 'y', position: 0.5, enabled: false },
    z: { axis: 'z', position: 0.5, enabled: false },
  },
  measurePoints: [],
  measureDistance: null,

  setActiveTool: (tool) => set({ activeTool: tool }),

  setSectionEnabled: (axis, enabled) =>
    set((s) => ({ sections: { ...s.sections, [axis]: { ...s.sections[axis], enabled } } })),

  setSectionPosition: (axis, position) =>
    set((s) => ({ sections: { ...s.sections, [axis]: { ...s.sections[axis], position } } })),

  addMeasurePoint: (pt) => {
    const pts = [...get().measurePoints, pt] as Array<[number, number, number]>
    if (pts.length === 2) {
      const dx = pts[1][0] - pts[0][0]
      const dy = pts[1][1] - pts[0][1]
      const dz = pts[1][2] - pts[0][2]
      set({ measurePoints: pts, measureDistance: Math.sqrt(dx*dx + dy*dy + dz*dz) })
    } else {
      set({ measurePoints: pts.slice(-1), measureDistance: null })
    }
  },

  clearMeasure: () => set({ measurePoints: [], measureDistance: null }),
}))
