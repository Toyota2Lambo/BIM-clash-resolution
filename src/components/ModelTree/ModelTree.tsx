import { useState } from 'react'
import { useModelStore } from '@/store/modelStore'
import { useModels } from '@/features/model-management/useModels'
import { DISCIPLINES } from '@/features/model-management/disciplines'
import { ViewpointsPanel } from '@/features/viewpoints/ViewpointsPanel'
import type { ModelEntry } from '@/store/modelStore'

// ─── Left panel tab button ────────────────────────────────────────────────────

function PanelTab({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: '5px 4px',
        fontSize: 10,
        fontWeight: active ? 600 : 400,
        color: active ? '#ffffff' : '#858585',
        background: active ? '#252526' : 'transparent',
        border: 'none',
        borderBottom: active ? '2px solid #0078d4' : '2px solid transparent',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
      {label}
    </button>
  )
}

// ─── Eye icon ─────────────────────────────────────────────────────────────────

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke={visible ? '#cccccc' : '#444444'}
      strokeWidth="1.8"
    >
      {visible ? (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      )}
    </svg>
  )
}

// ─── Selection Tree view ──────────────────────────────────────────────────────

function SelectionTreeView() {
  const { models } = useModelStore()
  const { removeModel, toggleVisibility } = useModels()
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [disciplineFilter, setDisciplineFilter] = useState<string | null>(null)

  const toggleExpand = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))

  const visibleModels = disciplineFilter
    ? models.filter((m) => m.discipline === disciplineFilter)
    : models

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Discipline filter pills */}
      {models.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 3,
            padding: '5px 8px',
            borderBottom: '1px solid #2a2a2a',
            flexShrink: 0,
          }}
        >
          <button
            onClick={() => setDisciplineFilter(null)}
            style={{
              padding: '2px 7px',
              fontSize: 9,
              borderRadius: 2,
              border: `1px solid ${disciplineFilter === null ? '#0078d4' : '#3e3e3e'}`,
              background: disciplineFilter === null ? '#0078d422' : 'transparent',
              color: disciplineFilter === null ? '#0078d4' : '#666',
              cursor: 'pointer',
              letterSpacing: 0.3,
            }}
          >
            ALL
          </button>
          {DISCIPLINES.map((d) => {
            const count = models.filter((m) => m.discipline === d.id).length
            if (count === 0) return null
            const active = disciplineFilter === d.id
            return (
              <button
                key={d.id}
                onClick={() => setDisciplineFilter(active ? null : d.id)}
                style={{
                  padding: '2px 7px',
                  fontSize: 9,
                  borderRadius: 2,
                  border: `1px solid ${active ? d.color : '#3e3e3e'}`,
                  background: active ? d.color + '22' : 'transparent',
                  color: active ? d.color : '#666',
                  cursor: 'pointer',
                  letterSpacing: 0.3,
                }}
              >
                {d.abbr} {count > 1 && <span style={{ opacity: 0.6 }}>{count}</span>}
              </button>
            )
          })}
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {models.length === 0 ? (
          <div style={{ padding: '20px 12px', color: '#555555', fontSize: 11, textAlign: 'center', lineHeight: 1.6 }}>
            No models loaded.
            <br />
            Use Add IFC in the ribbon to load files.
          </div>
        ) : (
          <>
            {/* Scene root node */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 8px',
                fontSize: 11,
                color: '#858585',
                borderBottom: '1px solid #2a2a2a',
              }}
            >
              <span style={{ color: '#555', fontSize: 8 }}>▼</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="1.6">
                <rect x="2" y="3" width="20" height="14" rx="1" />
                <path d="M8 21h8M12 17v4" />
              </svg>
              <span style={{ color: '#777' }}>Scene</span>
              <span style={{ marginLeft: 'auto', color: '#444', fontSize: 10 }}>
                {visibleModels.length}/{models.length}
              </span>
            </div>

            {visibleModels.map((model: ModelEntry) => {
              const isExpanded = !!expanded[model.id]
              return (
                <div key={model.id}>
                  <ModelRow
                    model={model}
                    isExpanded={isExpanded}
                    onToggleExpand={() => toggleExpand(model.id)}
                    onToggleVisibility={() => toggleVisibility(model.id)}
                    onRemove={() => removeModel(model.id)}
                  />
                  {isExpanded && (
                    <div style={{ paddingLeft: 22 }}>
                      {model.elements.length === 0 ? (
                        <div style={{ padding: '2px 10px 4px', fontSize: 10, color: '#444444' }}>
                          No elements parsed yet
                        </div>
                      ) : (
                        <>
                          {model.elements.slice(0, 8).map((el) => (
                            <div
                              key={el.id}
                              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '2px 8px', fontSize: 10, color: '#888888', cursor: 'default' }}
                              onMouseOver={(e) => (e.currentTarget.style.background = '#2a2d2e')}
                              onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
                            >
                              <span style={{ color: '#444', fontSize: 7, flexShrink: 0 }}>&#9632;</span>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{el.name}</span>
                              <span style={{ marginLeft: 'auto', color: '#444', fontSize: 9, flexShrink: 0 }}>{el.type}</span>
                            </div>
                          ))}
                          {model.elements.length > 8 && (
                            <div style={{ padding: '2px 8px 4px 20px', fontSize: 10, color: '#555555' }}>
                              +{model.elements.length - 8} more ({model.elements.length} total)
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}

// ─── Model row ────────────────────────────────────────────────────────────────

function ModelRow({
  model,
  isExpanded,
  onToggleExpand,
  onToggleVisibility,
  onRemove,
}: {
  model: ModelEntry
  isExpanded: boolean
  onToggleExpand: () => void
  onToggleVisibility: () => void
  onRemove: () => void
}) {
  const [hovered, setHovered] = useState(false)
  const [removeHovered, setRemoveHovered] = useState(false)

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 8px',
        background: hovered ? '#2a2d2e' : 'transparent',
        cursor: 'pointer',
        userSelect: 'none',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Expand toggle */}
      <span
        onClick={onToggleExpand}
        style={{
          color: '#666',
          fontSize: 8,
          width: 10,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isExpanded ? '▼' : '▶'}
      </span>

      {/* Color square */}
      <span
        style={{
          width: 10,
          height: 10,
          background: model.color,
          borderRadius: 1,
          flexShrink: 0,
          display: 'inline-block',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.3)',
        }}
      />

      {/* IFC file icon */}
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#666"
        strokeWidth="1.6"
        style={{ flexShrink: 0 }}
      >
        <path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z" />
        <polyline points="13 2 13 9 20 9" />
      </svg>

      {/* Name */}
      <span
        style={{
          fontSize: 11,
          color: '#cccccc',
          flex: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
        title={model.name}
      >
        {model.name}
      </span>

      {/* Discipline badge */}
      {(() => {
        const d = DISCIPLINES.find((x) => x.id === model.discipline)
        return d ? (
          <span
            style={{
              fontSize: 8,
              padding: '1px 4px',
              borderRadius: 2,
              border: `1px solid ${d.color}55`,
              color: d.color,
              flexShrink: 0,
              letterSpacing: 0.3,
            }}
          >
            {d.abbr}
          </span>
        ) : null
      })()}

      {/* Element count */}
      {model.elements.length > 0 && (
        <span style={{ fontSize: 9, color: '#555', flexShrink: 0 }}>
          {model.elements.length}
        </span>
      )}

      {/* Visibility toggle */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          onToggleVisibility()
        }}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '1px 2px',
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
        }}
        title={model.visible ? 'Hide model' : 'Show model'}
      >
        <EyeIcon visible={model.visible} />
      </button>

      {/* Remove button */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          onRemove()
        }}
        onMouseEnter={() => setRemoveHovered(true)}
        onMouseLeave={() => setRemoveHovered(false)}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '1px 2px',
          color: removeHovered ? '#e51400' : '#555555',
          fontSize: 11,
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
          lineHeight: 1,
        }}
        title="Remove model"
      >
        &#x2715;
      </button>
    </div>
  )
}

// ─── Properties tab placeholder ──────────────────────────────────────────────

function PropertiesView() {
  const { selectedElementId } = useModelStore()

  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      {!selectedElementId ? (
        <div
          style={{
            padding: '16px 12px',
            color: '#555555',
            fontSize: 11,
            lineHeight: 1.6,
          }}
        >
          Select an element in the viewport to view its properties.
        </div>
      ) : (
        <div style={{ padding: '8px 12px', fontSize: 11, color: '#cccccc' }}>
          <div
            style={{
              color: '#858585',
              fontSize: 10,
              marginBottom: 8,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Element Properties
          </div>
          <div style={{ color: '#666', fontStyle: 'italic' }}>
            ID: {selectedElementId}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── LeftPanel (main export) ──────────────────────────────────────────────────

export function LeftPanel() {
  const [tab, setTab] = useState<'tree' | 'props' | 'views'>('tree')

  return (
    <div
      style={{
        width: 240,
        background: '#252526',
        borderRight: '1px solid #3e3e3e',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      {/* Panel tab header */}
      <div style={{ display: 'flex', background: '#2d2d2d', borderBottom: '1px solid #3e3e3e', flexShrink: 0 }}>
        <PanelTab label="Selection Tree" active={tab === 'tree'}  onClick={() => setTab('tree')} />
        <PanelTab label="Properties"     active={tab === 'props'} onClick={() => setTab('props')} />
        <PanelTab label="Viewpoints"     active={tab === 'views'} onClick={() => setTab('views')} />
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {tab === 'tree'  && <SelectionTreeView />}
        {tab === 'props' && <PropertiesView />}
        {tab === 'views' && <ViewpointsPanel />}
      </div>
    </div>
  )
}

// Legacy alias — old import in App.tsx used ModelTree
export { LeftPanel as ModelTree }
