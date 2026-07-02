import { useState } from 'react'
import { useModelStore } from '@/store/modelStore'
import { useClashStore } from '@/store/clashStore'
import { useModels } from '@/features/model-management/useModels'
import { DisciplineModal } from '@/features/model-management/DisciplineModal'
import { useViewerToolsStore } from '@/store/viewerToolsStore'
import type { ElementEntry } from '@/store/modelStore'

interface ToolbarProps {
  revitAvailable: boolean
}

// ─── Ribbon sub-components ────────────────────────────────────────────────────

function RibbonGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        borderRight: '1px solid #3e3e3e',
        padding: '0 8px',
        gap: 2,
        minWidth: 0,
      }}
    >
      <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>{children}</div>
      <div
        style={{
          fontSize: 9,
          color: '#666666',
          marginTop: 2,
          whiteSpace: 'nowrap',
          letterSpacing: 0.3,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </div>
    </div>
  )
}

interface RibbonButtonProps {
  icon: React.ReactNode
  label: string
  onClick?: () => void
  disabled?: boolean
  active?: boolean
  title?: string
}

function RibbonButton({ icon, label, onClick, disabled, active, title }: RibbonButtonProps) {
  const [hovered, setHovered] = useState(false)

  const bg = active
    ? '#094771'
    : hovered && !disabled
    ? '#3e3e3e'
    : 'transparent'

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        padding: '6px 10px',
        borderRadius: 2,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        background: bg,
        color: '#cccccc',
        border: 'none',
        minWidth: 48,
        transition: 'background 0.1s',
      }}
    >
      <span style={{ fontSize: 18, lineHeight: 1 }}>{icon}</span>
      <span style={{ fontSize: 10, whiteSpace: 'nowrap', letterSpacing: 0.2 }}>{label}</span>
    </button>
  )
}

// ─── Separator ────────────────────────────────────────────────────────────────

function RibbonSeparator() {
  return (
    <div
      style={{
        width: 1,
        alignSelf: 'stretch',
        background: '#3e3e3e',
        margin: '4px 0',
        flexShrink: 0,
      }}
    />
  )
}

// ─── SVG icons (inline, no emoji) ────────────────────────────────────────────

const IconFolder = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
  </svg>
)

const IconBolt = ({ spinning }: { spinning?: boolean }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="currentColor"
    style={spinning ? { animation: 'spin 1s linear infinite' } : undefined}
  >
    <path d="M13 2L4.09 12.5H11L10 22l8.91-10.5H13L13 2z" />
  </svg>
)

const IconBuilding = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <rect x="2" y="3" width="20" height="18" rx="1" />
    <path d="M8 21V8M16 21V8M2 12h20" />
  </svg>
)

const IconOrbit = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <circle cx="12" cy="12" r="3" />
    <ellipse cx="12" cy="12" rx="10" ry="4" />
    <line x1="12" y1="2" x2="12" y2="22" />
  </svg>
)

const IconPan = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M12 12h0" />
    <circle cx="12" cy="12" r="2" />
  </svg>
)

const IconZoom = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <circle cx="10" cy="10" r="6" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="10" y1="7" x2="10" y2="13" />
    <line x1="7" y1="10" x2="13" y2="10" />
  </svg>
)

// ─── Main component ───────────────────────────────────────────────────────────

const TABS = ['Home', 'Viewpoint', 'Review', 'Output'] as const
type Tab = (typeof TABS)[number]

export function Toolbar({ revitAvailable }: ToolbarProps) {
  const [activeTab, setActiveTab] = useState<Tab>('Home')
  const [pendingRecords, setPendingRecords] = useState<ModelRecord[]>([])
  const { models } = useModelStore()
  const { setClashes, setRunning, isRunning, clearClashes } = useClashStore()
  const { pickModelsFromDialog, loadPickedModels, removeModel } = useModels()
  const { activeTool, sections, setActiveTool, setSectionEnabled } = useViewerToolsStore()

  const openRvt = async () => {
    const filePath = await window.electronAPI?.openRvtFile()
    if (!filePath) return
    const exportedIfc = await window.electronAPI?.exportRvt(filePath)
    if (!exportedIfc) return
    await window.electronAPI?.modelAddPath(exportedIfc)
  }

  const handleAddIfc = async () => {
    const records = await pickModelsFromDialog()
    if (records.length) setPendingRecords(records)
  }

  const handleDisciplineConfirm = async (assignments: Record<string, string>) => {
    const toLoad = pendingRecords
    setPendingRecords([])
    await loadPickedModels(toLoad, assignments)
  }

  const handleDisciplineCancel = async () => {
    const toRemove = pendingRecords
    setPendingRecords([])
    for (const r of toRemove) await removeModel(r.id)
  }

  const toPayload = (m: (typeof models)[number]) =>
    m.elements.map((el: ElementEntry) => ({
      modelId: m.id,
      elementId: el.id,
      name: el.name,
      boundingBox: {
        min: el.boundingBox.min.toArray() as [number, number, number],
        max: el.boundingBox.max.toArray() as [number, number, number],
      },
    }))

  const runClash = async () => {
    if (models.length < 2) return
    setRunning(true)
    clearClashes()

    const allClashes: import('@/store/clashStore').ClashResult[] = []
    for (let i = 0; i < models.length; i++) {
      for (let j = i + 1; j < models.length; j++) {
        const result = await window.electronAPI?.runClashDetection({
          modelA: toPayload(models[i]),
          modelB: toPayload(models[j]),
        })
        if (result) allClashes.push(...result)
      }
    }

    setClashes(allClashes)
    setRunning(false)
  }

  return (
    <>
      {pendingRecords.length > 0 && (
        <DisciplineModal
          records={pendingRecords}
          onConfirm={handleDisciplineConfirm}
          onCancel={handleDisciplineCancel}
        />
      )}

      <div
        style={{
          background: '#2b2b2b',
          borderBottom: '1px solid #3e3e3e',
          flexShrink: 0,
          userSelect: 'none',
        }}
      >
        {/* Tab row */}
        <div style={{ display: 'flex', borderBottom: '1px solid #3e3e3e', background: '#2d2d2d' }}>
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '5px 18px',
                fontSize: 11,
                color: activeTab === tab ? '#ffffff' : '#999999',
                background: activeTab === tab ? '#2b2b2b' : 'transparent',
                border: 'none',
                borderBottom: `2px solid ${activeTab === tab ? '#0078d4' : 'transparent'}`,
                cursor: 'pointer',
                letterSpacing: 0.3,
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Home tab */}
        {activeTab === 'Home' && (
          <div style={{ display: 'flex', alignItems: 'stretch', padding: '4px 4px 0' }}>
            <RibbonGroup label="File">
              <RibbonButton icon={<IconFolder />} label="Add IFC" onClick={handleAddIfc} title="Open IFC file(s)" />
              {revitAvailable && (
                <RibbonButton icon={<IconBuilding />} label="Revit" onClick={openRvt} title="Open Revit project (.rvt)" />
              )}
            </RibbonGroup>

            <RibbonSeparator />

            <RibbonGroup label="Navigate">
              <RibbonButton icon={<IconOrbit />} label="Orbit" title="Orbit (O)" />
              <RibbonButton icon={<IconPan />} label="Pan" title="Pan (P)" />
              <RibbonButton icon={<IconZoom />} label="Zoom" title="Zoom (Z)" />
            </RibbonGroup>

            <RibbonSeparator />

            <RibbonGroup label="Clash Detection">
              <RibbonButton
                icon={<IconBolt spinning={isRunning} />}
                label={isRunning ? 'Running…' : 'Run Clash'}
                onClick={runClash}
                disabled={models.length < 2 || isRunning}
                active={isRunning}
                title={models.length < 2 ? 'Load at least 2 models to run' : 'Run clash detection across all model pairs'}
              />
            </RibbonGroup>

            {models.length < 2 && (
              <div style={{ display: 'flex', alignItems: 'center', paddingLeft: 12, fontSize: 10, color: '#666666', fontStyle: 'italic' }}>
                Load at least 2 models to run clash detection
              </div>
            )}
          </div>
        )}

        {/* Review tab */}
        {activeTab === 'Review' && (
          <div style={{ display: 'flex', alignItems: 'stretch', padding: '4px 4px 0' }}>
            <RibbonGroup label="Clash">
              <RibbonButton
                icon={<IconBolt spinning={isRunning} />}
                label={isRunning ? 'Running…' : 'Run Clash'}
                onClick={runClash}
                disabled={models.length < 2 || isRunning}
                active={isRunning}
              />
            </RibbonGroup>
            <RibbonSeparator />
            <RibbonGroup label="Measure">
              <RibbonButton icon={<IconZoom />} label="Distance" title="Measure distance between two points" />
            </RibbonGroup>
            <RibbonSeparator />
            <RibbonGroup label="Section">
              <RibbonButton icon={<IconOrbit />} label="Section X" title="Section plane along X axis" />
              <RibbonButton icon={<IconOrbit />} label="Section Y" title="Section plane along Y axis" />
              <RibbonButton icon={<IconOrbit />} label="Section Z" title="Section plane along Z axis" />
            </RibbonGroup>
          </div>
        )}

        {/* Output tab */}
        {activeTab === 'Output' && (
          <div style={{ display: 'flex', alignItems: 'stretch', padding: '4px 4px 0' }}>
            <RibbonGroup label="Export">
              <RibbonButton icon={<IconFolder />} label="CSV" title="Export clash report as CSV" onClick={() => document.dispatchEvent(new CustomEvent('export-csv'))} />
              <RibbonButton icon={<IconFolder />} label="PDF" title="Export clash report as PDF" onClick={() => document.dispatchEvent(new CustomEvent('export-pdf'))} />
              <RibbonButton icon={<IconFolder />} label="HTML" title="Export clash report as HTML" onClick={() => document.dispatchEvent(new CustomEvent('export-html'))} />
            </RibbonGroup>
          </div>
        )}

        {/* Viewpoint tab */}
        {activeTab === 'Viewpoint' && (
          <div style={{ display: 'flex', alignItems: 'stretch', padding: '4px 4px 0' }}>
            <RibbonGroup label="Navigate">
              <RibbonButton icon={<IconOrbit />} label="Orbit" title="Orbit mode" />
              <RibbonButton icon={<IconPan />} label="Pan" title="Pan mode" />
              <RibbonButton icon={<IconZoom />} label="Zoom" title="Zoom mode" />
            </RibbonGroup>
            <RibbonSeparator />
            <RibbonGroup label="Viewpoints">
              <RibbonButton icon={<IconFolder />} label="Save View" title="Save current camera viewpoint" onClick={() => document.dispatchEvent(new CustomEvent('viewpoint-save'))} />
            </RibbonGroup>
          </div>
        )}

        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    </>
  )
}

// Named alias so App.tsx can import either name
export { Toolbar as RibbonBar }
