import { create } from 'zustand'
import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

interface SceneState {
  scene: THREE.Scene | null
  camera: THREE.PerspectiveCamera | null
  controls: OrbitControls | null
  setScene: (scene: THREE.Scene) => void
  setCamera: (camera: THREE.PerspectiveCamera) => void
  setControls: (controls: OrbitControls) => void
}

export const useSceneStore = create<SceneState>((set) => ({
  scene: null,
  camera: null,
  controls: null,
  setScene: (scene) => set({ scene }),
  setCamera: (camera) => set({ camera }),
  setControls: (controls) => set({ controls }),
}))
