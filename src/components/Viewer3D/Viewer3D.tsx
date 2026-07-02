import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { useClashOverlay } from './useClashOverlay'
import { useModelStore } from '@/store/modelStore'
import { useClashStore } from '@/store/clashStore'
import { useSceneStore } from '@/store/sceneStore'
import { useViewerToolsStore } from '@/store/viewerToolsStore'
import { useIfcLoader } from './useIfcLoader'

export function Viewer3D() {
  const canvasRef   = useRef<HTMLDivElement>(null)
  const sceneRef    = useRef<THREE.Scene | null>(null)
  const cameraRef   = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)

  const { setScene, setCamera, setControls } = useSceneStore()
  const scene = useSceneStore((s) => s.scene)
  const { models, setSelectedElement } = useModelStore()
  const { clashes, selectedClashId, setSelectedClash } = useClashStore()
  const { loadIfc } = useIfcLoader(scene)
  const {
    activeTool, sections, measureDistance,
    setSectionEnabled, setSectionPosition, addMeasurePoint, clearMeasure, setActiveTool,
  } = useViewerToolsStore()

  useClashOverlay(scene)

  // ── Init Three.js ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!canvasRef.current) return

    const s = new THREE.Scene()
    s.background = new THREE.Color('#1e1e1e')
    s.add(new THREE.AmbientLight(0xffffff, 0.6))
    const dir = new THREE.DirectionalLight(0xffffff, 0.8)
    dir.position.set(10, 20, 10)
    s.add(dir)
    s.add(new THREE.GridHelper(100, 20, '#333333', '#2a2a2a'))

    const camera = new THREE.PerspectiveCamera(
      60, canvasRef.current.clientWidth / canvasRef.current.clientHeight, 0.1, 2000
    )
    camera.position.set(20, 20, 20)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(canvasRef.current.clientWidth, canvasRef.current.clientHeight)
    renderer.localClippingEnabled = true
    canvasRef.current.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05

    sceneRef.current  = s
    cameraRef.current  = camera
    controlsRef.current = controls
    rendererRef.current = renderer
    setScene(s)
    setCamera(camera)
    setControls(controls)

    let animId: number
    const animate = () => {
      animId = requestAnimationFrame(animate)
      controls.update()
      renderer.render(s, camera)
    }
    animate()

    const ro = new ResizeObserver(() => {
      if (!canvasRef.current) return
      const w = canvasRef.current.clientWidth, h = canvasRef.current.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(canvasRef.current)

    return () => {
      cancelAnimationFrame(animId)
      ro.disconnect()
      renderer.dispose()
      canvasRef.current?.removeChild(renderer.domElement)
    }
  }, [])

  // ── Update clipping planes when sections change ────────────────────────────
  useEffect(() => {
    if (!rendererRef.current) return
    const planes: THREE.Plane[] = []
    const axes: Array<'x' | 'y' | 'z'> = ['x', 'y', 'z']
    for (const axis of axes) {
      const s = sections[axis]
      if (!s.enabled) continue
      const normal = axis === 'x' ? new THREE.Vector3(-1, 0, 0)
                   : axis === 'y' ? new THREE.Vector3(0, -1, 0)
                   : new THREE.Vector3(0, 0, -1)
      // Convert 0..1 to world space using scene bounding box estimate
      const worldPos = (s.position - 0.5) * 100
      planes.push(new THREE.Plane(normal, worldPos))
    }
    rendererRef.current.clippingPlanes = planes
  }, [sections])

  // ── Model visibility ───────────────────────────────────────────────────────
  useEffect(() => {
    models.forEach((m: import('@/store/modelStore').ModelEntry) => {
      if (m.object3D) m.object3D.visible = m.visible
    })
  }, [models])

  // ── Fly to selected clash (from store OR focus-clash event) ────────────────
  const flyToClash = (clashId: string) => {
    const clash = clashes.find((c) => c.id === clashId)
    if (!clash || !cameraRef.current || !controlsRef.current) return
    const target = new THREE.Vector3(...clash.point)
    controlsRef.current.target.copy(target)
    cameraRef.current.position.set(target.x + 5, target.y + 5, target.z + 5)
    controlsRef.current.update()
  }

  useEffect(() => {
    if (selectedClashId) flyToClash(selectedClashId)
  }, [selectedClashId, clashes])

  useEffect(() => {
    const handler = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      if (id) { setSelectedClash(id); flyToClash(id) }
    }
    document.addEventListener('focus-clash', handler)
    return () => document.removeEventListener('focus-clash', handler)
  }, [clashes])

  // ── Ribbon custom events (run-clash, viewpoint-save handled elsewhere) ─────
  useEffect(() => {
    const handler = () => clearMeasure()
    document.addEventListener('measure-clear', handler)
    return () => document.removeEventListener('measure-clear', handler)
  }, [])

  // ── Click handler (select / measure) ──────────────────────────────────────
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!sceneRef.current || !cameraRef.current || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(mouse, cameraRef.current)

    if (activeTool === 'measure') {
      // Intersect with a large ground plane to get a 3D position
      const hits = raycaster.intersectObjects(sceneRef.current.children, true)
      if (hits.length > 0) {
        const pt = hits[0].point
        addMeasurePoint([pt.x, pt.y, pt.z])
      }
      return
    }

    const hits = raycaster.intersectObjects(sceneRef.current.children, true)
    if (hits.length === 0) return
    const hit = hits[0].object
    if (hit.userData.clashId) {
      setSelectedClash(hit.userData.clashId)
    } else if (hit.userData.expressID) {
      setSelectedElement(`${hit.userData.modelId}::${hit.userData.expressID}`)
    }
  }

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    for (const file of Array.from(e.dataTransfer.files)) {
      if (file.name.endsWith('.ifc')) {
        const buffer = await file.arrayBuffer()
        await loadIfc(file.name, buffer)
      }
    }
  }

  const anySectionActive = sections.x.enabled || sections.y.enabled || sections.z.enabled

  return (
    <div
      ref={canvasRef}
      style={{ width: '100%', height: '100%', position: 'relative', cursor: activeTool === 'measure' ? 'crosshair' : 'default' }}
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      {/* Empty state */}
      {models.length === 0 && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', userSelect: 'none' }}>
          <div style={{ textAlign: 'center', opacity: 0.25 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>⬡</div>
            <p style={{ color: '#fff', fontSize: 16, fontWeight: 500, margin: 0 }}>Drop IFC files here</p>
            <p style={{ color: '#888', fontSize: 13, marginTop: 4 }}>or use Add IFC in the ribbon</p>
          </div>
        </div>
      )}

      {/* Measure distance overlay */}
      {activeTool === 'measure' && (
        <div style={{
          position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
          background: '#1e1e1ecc', border: '1px solid #3e3e3e', borderRadius: 4,
          padding: '6px 14px', fontSize: 11, color: '#cccccc', display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {measureDistance !== null
            ? <>
                <span style={{ color: '#0078d4', fontWeight: 700, fontFamily: 'monospace', fontSize: 13 }}>
                  {measureDistance.toFixed(3)} m
                </span>
                <button onClick={() => { clearMeasure(); setActiveTool('orbit') }}
                  style={{ background: 'none', border: 'none', color: '#858585', cursor: 'pointer', fontSize: 11 }}>
                  Clear ✕
                </button>
              </>
            : <span>Click two points to measure distance</span>
          }
        </div>
      )}

      {/* Section plane controls overlay */}
      {anySectionActive && (
        <div style={{
          position: 'absolute', top: 12, right: 12,
          background: '#1e1e1ecc', border: '1px solid #3e3e3e', borderRadius: 4,
          padding: '8px 10px', fontSize: 10, color: '#cccccc', minWidth: 160,
        }}>
          <div style={{ color: '#666', fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>Section Planes</div>
          {(['x', 'y', 'z'] as const).map((axis) => sections[axis].enabled && (
            <div key={axis} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <span style={{ color: axis === 'x' ? '#e51400' : axis === 'y' ? '#22c55e' : '#0078d4', fontWeight: 700, width: 10 }}>
                {axis.toUpperCase()}
              </span>
              <input
                type="range" min={0} max={100} value={Math.round(sections[axis].position * 100)}
                onChange={(e) => setSectionPosition(axis, Number(e.target.value) / 100)}
                style={{ flex: 1, accentColor: '#0078d4' }}
              />
              <button
                onClick={() => setSectionEnabled(axis, false)}
                style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', fontSize: 10 }}
              >✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
