import { create } from 'zustand'
import * as THREE from 'three'

export interface ModelEntry {
  id: string
  name: string
  filePath: string
  color: string
  visible: boolean
  object3D: THREE.Group | null
  elements: ElementEntry[]
}

export interface ElementEntry {
  id: number
  name: string
  type: string
  modelId: string
  boundingBox: THREE.Box3
  visible: boolean
}

interface ModelState {
  models: ModelEntry[]
  selectedElementId: string | null
  addModel: (model: ModelEntry) => void
  removeModel: (id: string) => void
  toggleModelVisibility: (id: string) => void
  setSelectedElement: (id: string | null) => void
  updateModelObject: (id: string, object3D: THREE.Group) => void
  setModelElements: (modelId: string, elements: ElementEntry[]) => void
}

const MODEL_COLORS = ['#4fc3f7', '#81c784', '#ffb74d', '#f06292', '#ce93d8', '#80cbc4']

export const useModelStore = create<ModelState>((set) => ({
  models: [],
  selectedElementId: null,

  addModel: (model) =>
    set((state) => {
      const color = MODEL_COLORS[state.models.length % MODEL_COLORS.length]
      return { models: [...state.models, { ...model, color }] }
    }),

  removeModel: (id) =>
    set((state) => ({ models: state.models.filter((m) => m.id !== id) })),

  toggleModelVisibility: (id) =>
    set((state) => ({
      models: state.models.map((m) =>
        m.id === id ? { ...m, visible: !m.visible } : m
      ),
    })),

  setSelectedElement: (id) => set({ selectedElementId: id }),

  updateModelObject: (id, object3D) =>
    set((state) => ({
      models: state.models.map((m) => (m.id === id ? { ...m, object3D } : m)),
    })),

  setModelElements: (modelId, elements) =>
    set((state) => ({
      models: state.models.map((m) =>
        m.id === modelId ? { ...m, elements } : m
      ),
    })),
}))
