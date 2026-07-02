import { useEffect, useState } from 'react'
import { useSceneStore } from '@/store/sceneStore'

interface ViewpointRecord {
  id: string
  name: string
  camera: { position: [number, number, number]; target: [number, number, number]; up: [number, number, number] }
  createdAt: number
}

export function ViewpointsPanel() {
  const [viewpoints, setViewpoints] = useState<ViewpointRecord[]>([])
  const [saving, setSaving] = useState(false)
  const camera   = useSceneStore((s) => s.camera)
  const controls = useSceneStore((s) => s.controls)
  const api      = window.electronAPI

  const load = async () => {
    if (!api) return
    const list = await api.viewpointList()
    setViewpoints(list as ViewpointRecord[])
  }

  useEffect(() => { load() }, [])

  // Listen for ribbon "Save View" button
  useEffect(() => {
    const handler = () => saveViewpoint()
    document.addEventListener('viewpoint-save', handler)
    return () => document.removeEventListener('viewpoint-save', handler)
  }, [camera, controls])

  const saveViewpoint = async () => {
    if (!api || !camera || !controls) return
    setSaving(true)
    const name = `View ${new Date().toLocaleTimeString()}`
    await api.viewpointSave(name, {
      position: camera.position.toArray() as [number, number, number],
      target:   controls.target.toArray() as [number, number, number],
      up:       camera.up.toArray() as [number, number, number],
    })
    await load()
    setSaving(false)
  }

  const restoreViewpoint = (vp: ViewpointRecord) => {
    if (!camera || !controls) return
    camera.position.set(...vp.camera.position)
    controls.target.set(...vp.camera.target)
    camera.up.set(...vp.camera.up)
    controls.update()
  }

  const deleteViewpoint = async (id: string) => {
    if (!api) return
    await api.viewpointDelete(id)
    setViewpoints((prev) => prev.filter((v) => v.id !== id))
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 4, padding: '5px 8px', borderBottom: '1px solid #2a2a2a', flexShrink: 0 }}>
        <button
          onClick={saveViewpoint}
          disabled={saving || !camera}
          style={{
            padding: '3px 10px', fontSize: 10, background: '#0078d4', color: '#fff',
            border: 'none', borderRadius: 2, cursor: camera ? 'pointer' : 'not-allowed',
            opacity: saving || !camera ? 0.5 : 1,
          }}
        >
          {saving ? 'Saving…' : 'Save Current View'}
        </button>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {viewpoints.length === 0 ? (
          <div style={{ padding: '16px 12px', color: '#555', fontSize: 11, textAlign: 'center' }}>
            No saved viewpoints.<br />Click "Save Current View" to capture the camera.
          </div>
        ) : viewpoints.map((vp) => (
          <div
            key={vp.id}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 8px', borderBottom: '1px solid #2a2a2a', cursor: 'pointer',
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = '#2a2d2e')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
            onClick={() => restoreViewpoint(vp)}
          >
            {/* Camera icon */}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="1.6">
              <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>

            <span style={{ flex: 1, fontSize: 11, color: '#cccccc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {vp.name}
            </span>

            <span style={{ fontSize: 9, color: '#555', flexShrink: 0 }}>
              {new Date(vp.createdAt).toLocaleTimeString()}
            </span>

            <button
              onClick={(e) => { e.stopPropagation(); deleteViewpoint(vp.id) }}
              style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', fontSize: 11, padding: '0 2px' }}
              onMouseOver={(e) => (e.currentTarget.style.color = '#e51400')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#555')}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
