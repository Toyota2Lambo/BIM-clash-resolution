import { useModelStore } from '@/store/modelStore'
import { useClashStore } from '@/store/clashStore'
import { useSceneStore } from '@/store/sceneStore'
import { useIfcLoader } from '@/components/Viewer3D/useIfcLoader'
import type { ElementEntry } from '@/store/modelStore'

interface ToolbarProps {
  revitAvailable: boolean
}

export function Toolbar({ revitAvailable }: ToolbarProps) {
  const { models } = useModelStore()
  const { setClashes, setRunning, isRunning, clearClashes } = useClashStore()
  const scene = useSceneStore((s) => s.scene)
  const { loadIfc } = useIfcLoader(scene)

  const openIfc = async () => {
    const paths = await window.electronAPI?.openIfcFile()
    if (!paths) return
    for (const filePath of paths) {
      const buffer = await window.electronAPI?.readFile(filePath)
      if (buffer) await loadIfc(filePath, buffer)
    }
  }

  const openRvt = async () => {
    const filePath = await window.electronAPI?.openRvtFile()
    if (!filePath) return
    const exportedIfc = await window.electronAPI?.exportRvt(filePath)
    if (!exportedIfc) return
    const buffer = await window.electronAPI?.readFile(exportedIfc)
    if (buffer) await loadIfc(exportedIfc, buffer)
  }

  const runClash = async () => {
    if (models.length < 2) return
    setRunning(true)
    clearClashes()

    const modelA = models[0]
    const modelB = models[1]

    const toPayload = (m: typeof modelA) =>
      m.elements.map((el: ElementEntry) => ({
        modelId: m.id,
        elementId: el.id,
        name: el.name,
        boundingBox: {
          min: el.boundingBox.min.toArray() as [number, number, number],
          max: el.boundingBox.max.toArray() as [number, number, number],
        },
      }))

    const clashes = await window.electronAPI?.runClashDetection({
      modelA: toPayload(modelA),
      modelB: toPayload(modelB),
    })

    setClashes(clashes ?? [])
    setRunning(false)
  }

  return (
    <div className="flex items-center gap-1 px-3 py-2 bg-[#0f0f23] border-b border-[#2a2a4a] select-none">
      {/* Logo */}
      <div className="flex items-center gap-2 mr-4">
        <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center text-xs font-bold text-white">C</div>
        <span className="text-white font-semibold text-sm tracking-wide">ClashDetect</span>
      </div>

      <div className="h-5 w-px bg-[#2a2a4a] mx-1" />

      <button onClick={openIfc} className="toolbar-btn">
        <span className="mr-1">📂</span> Open IFC
      </button>

      {revitAvailable && (
        <button onClick={openRvt} className="toolbar-btn">
          <span className="mr-1">🏗</span> Open Revit
        </button>
      )}

      <div className="h-5 w-px bg-[#2a2a4a] mx-1" />

      <button
        onClick={runClash}
        disabled={models.length < 2 || isRunning}
        className="toolbar-btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {isRunning ? (
          <>
            <span className="animate-spin mr-1">⟳</span> Running…
          </>
        ) : (
          <>
            <span className="mr-1">⚡</span> Run Clash
          </>
        )}
      </button>

      {models.length < 2 && (
        <span className="text-xs text-gray-500 ml-2">Load at least 2 models to run clash</span>
      )}
    </div>
  )
}
