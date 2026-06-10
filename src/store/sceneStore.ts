import { create } from 'zustand'
import * as THREE from 'three'

interface SceneState {
  scene: THREE.Scene | null
  setScene: (scene: THREE.Scene) => void
}

export const useSceneStore = create<SceneState>((set) => ({
  scene: null,
  setScene: (scene) => set({ scene }),
}))
