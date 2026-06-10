import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { useClashOverlay } from './useClashOverlay'
import { useModelStore } from '@/store/modelStore'
import { useClashStore } from '@/store/clashStore'
import { useSceneStore } from '@/store/sceneStore'
import { useIfcLoader } from './useIfcLoader'

export function Viewer3D() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)

  const { setScene } = useSceneStore()
  const scene = useSceneStore((s) => s.scene)
  const { models, setSelectedElement } = useModelStore()
  const { clashes, selectedClashId, setSelectedClash } = useClashStore()
  const { loadIfc } = useIfcLoader(scene)

  useClashOverlay(scene)

  // Init Three.js scene
  useEffect(() => {
    if (!canvasRef.current) return

    const s = new THREE.Scene()
    s.background = new THREE.Color('#1a1a2e')
    s.add(new THREE.AmbientLight(0xffffff, 0.6))
    const dir = new THREE.DirectionalLight(0xffffff, 0.8)
    dir.position.set(10, 20, 10)
    s.add(dir)

    // Grid helper
    const grid = new THREE.GridHelper(100, 20, '#333355', '#222244')
    s.add(grid)

    const camera = new THREE.PerspectiveCamera(
      60,
      canvasRef.current.clientWidth / canvasRef.current.clientHeight,
      0.1,
      2000
    )
    camera.position.set(20, 20, 20)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(canvasRef.current.clientWidth, canvasRef.current.clientHeight)
    canvasRef.current.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05

    sceneRef.current = s
    cameraRef.current = camera
    controlsRef.current = controls
    setScene(s)
    // eslint-disable-next-line react-hooks/exhaustive-deps

    let animId: number
    const animate = () => {
      animId = requestAnimationFrame(animate)
      controls.update()
      renderer.render(s, camera)
    }
    animate()

    const resizeObserver = new ResizeObserver(() => {
      if (!canvasRef.current) return
      const w = canvasRef.current.clientWidth
      const h = canvasRef.current.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    resizeObserver.observe(canvasRef.current)

    return () => {
      cancelAnimationFrame(animId)
      resizeObserver.disconnect()
      renderer.dispose()
      canvasRef.current?.removeChild(renderer.domElement)
    }
  }, [])

  // Sync model visibility
  useEffect(() => {
    models.forEach((m: import('@/store/modelStore').ModelEntry) => {
      if (m.object3D) m.object3D.visible = m.visible
    })
  }, [models])

  // Fly to selected clash
  useEffect(() => {
    if (!selectedClashId || !cameraRef.current || !controlsRef.current) return
    const clash = clashes.find((c) => c.id === selectedClashId)
    if (!clash) return
    const target = new THREE.Vector3(...clash.point)
    controlsRef.current.target.copy(target)
    cameraRef.current.position.set(
      target.x + 5,
      target.y + 5,
      target.z + 5,
    )
    controlsRef.current.update()
  }, [selectedClashId, clashes])

  // Click to select element or clash marker
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!sceneRef.current || !cameraRef.current || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(mouse, cameraRef.current)
    const hits = raycaster.intersectObjects(sceneRef.current.children, true)
    if (hits.length === 0) return
    const hit = hits[0].object
    if (hit.userData.clashId) {
      setSelectedClash(hit.userData.clashId)
    } else if (hit.userData.expressID) {
      setSelectedElement(`${hit.userData.modelId}::${hit.userData.expressID}`)
    }
  }

  // Drop IFC files
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    for (const file of Array.from(e.dataTransfer.files)) {
      if (file.name.endsWith('.ifc')) {
        const buffer = await file.arrayBuffer()
        await loadIfc(file.name, buffer)
      }
    }
  }

  return (
    <div
      ref={canvasRef}
      className="w-full h-full relative"
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      {models.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
          <div className="text-center opacity-40">
            <div className="text-5xl mb-4">⬡</div>
            <p className="text-white text-lg font-medium">Drop IFC files here</p>
            <p className="text-gray-400 text-sm mt-1">or use File → Open to load models</p>
          </div>
        </div>
      )}
    </div>
  )
}
