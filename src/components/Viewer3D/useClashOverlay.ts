import { useEffect } from 'react'
import * as THREE from 'three'
import { useClashStore } from '@/store/clashStore'
import { useModelStore } from '@/store/modelStore'

const CLASH_MARKER_NAME = '__clash_markers__'

export function useClashOverlay(scene: THREE.Scene | null) {
  const { clashes, selectedClashId } = useClashStore()
  const { models } = useModelStore()

  // Highlight clashing elements
  useEffect(() => {
    if (!scene) return

    // Reset all materials
    models.forEach((m) => {
      m.object3D?.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh) {
          const mat = child.material as THREE.MeshLambertMaterial
          mat.color.set(m.color)
          mat.opacity = 0.85
          mat.emissive.set(0x000000)
        }
      })
    })

    if (!selectedClashId) return

    const clash = clashes.find((c) => c.id === selectedClashId)
    if (!clash) return

    const highlight = (modelId: string, expressID: number) => {
      const model = models.find((m) => m.id === modelId)
      model?.object3D?.traverse((child: THREE.Object3D) => {
        if (child instanceof THREE.Mesh && child.userData.expressID === expressID) {
          const mat = child.material as THREE.MeshLambertMaterial
          mat.color.set('#ff4444')
          mat.emissive.set('#330000')
          mat.opacity = 1
        }
      })
    }

    highlight(clash.elementA.modelId, clash.elementA.elementId)
    highlight(clash.elementB.modelId, clash.elementB.elementId)
  }, [scene, selectedClashId, clashes, models])

  // Clash point markers
  useEffect(() => {
    if (!scene) return

    // Remove old markers
    const old = scene.getObjectByName(CLASH_MARKER_NAME)
    if (old) scene.remove(old)

    if (clashes.length === 0) return

    const markerGroup = new THREE.Group()
    markerGroup.name = CLASH_MARKER_NAME

    clashes.forEach((clash: import('@/store/clashStore').ClashResult) => {
      const geo = new THREE.SphereGeometry(0.15, 8, 8)
      const mat = new THREE.MeshBasicMaterial({
        color: clash.id === selectedClashId ? '#ff0000' : '#ff9900',
      })
      const sphere = new THREE.Mesh(geo, mat)
      sphere.position.set(clash.point[0], clash.point[1], clash.point[2])
      sphere.userData.clashId = clash.id
      markerGroup.add(sphere)
    })

    scene.add(markerGroup)
  }, [scene, clashes, selectedClashId])
}
