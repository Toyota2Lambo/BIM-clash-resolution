import { useState } from 'react'
import { DISCIPLINES } from './disciplines'

interface PendingRecord {
  id: string
  name: string
}

interface Props {
  records: PendingRecord[]
  onConfirm: (assignments: Record<string, string>) => void
  onCancel: () => void
}

export function DisciplineModal({ records, onConfirm, onCancel }: Props) {
  const [assignments, setAssignments] = useState<Record<string, string>>(
    Object.fromEntries(records.map((r) => [r.id, 'other']))
  )

  const assign = (modelId: string, disciplineId: string) =>
    setAssignments((prev) => ({ ...prev, [modelId]: disciplineId }))

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onCancel}
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.65)' }}
      />

      {/* Dialog */}
      <div
        style={{
          position: 'relative',
          background: '#252526',
          border: '1px solid #3e3e3e',
          borderRadius: 4,
          width: 540,
          maxWidth: '90vw',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}
      >
        {/* Title bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 16px',
            background: '#2d2d2d',
            borderBottom: '1px solid #3e3e3e',
            borderRadius: '4px 4px 0 0',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, color: '#fff' }}>
            Assign Model Disciplines
          </span>
          <button
            onClick={onCancel}
            style={{
              background: 'none',
              border: 'none',
              color: '#858585',
              cursor: 'pointer',
              fontSize: 14,
              lineHeight: 1,
              padding: '0 2px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Subtitle */}
        <div
          style={{
            padding: '8px 16px',
            fontSize: 11,
            color: '#858585',
            borderBottom: '1px solid #2a2a2a',
            flexShrink: 0,
          }}
        >
          Assign a discipline to each model for colour coding and clash-pair filtering.
        </div>

        {/* Model rows */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '8px 0' }}>
          {records.map((record) => {
            const active = assignments[record.id] ?? 'other'
            return (
              <div
                key={record.id}
                style={{
                  padding: '8px 16px',
                  borderBottom: '1px solid #2a2a2a',
                }}
              >
                {/* File name */}
                <div
                  style={{
                    fontSize: 11,
                    color: '#cccccc',
                    marginBottom: 8,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={record.name}
                >
                  {record.name}
                </div>

                {/* Discipline buttons */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {DISCIPLINES.map((d) => {
                    const isActive = active === d.id
                    return (
                      <button
                        key={d.id}
                        onClick={() => assign(record.id, d.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 10px',
                          borderRadius: 2,
                          border: `1px solid ${isActive ? d.color : '#3e3e3e'}`,
                          background: isActive ? d.color + '22' : 'transparent',
                          color: isActive ? d.color : '#858585',
                          cursor: 'pointer',
                          fontSize: 10,
                          fontWeight: isActive ? 700 : 400,
                          letterSpacing: 0.4,
                          transition: 'all 0.1s',
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: d.color,
                            flexShrink: 0,
                            display: 'inline-block',
                          }}
                        />
                        {d.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
            padding: '10px 16px',
            borderTop: '1px solid #3e3e3e',
            flexShrink: 0,
          }}
        >
          <button
            onClick={onCancel}
            style={{
              padding: '5px 16px',
              fontSize: 11,
              background: 'transparent',
              border: '1px solid #3e3e3e',
              borderRadius: 2,
              color: '#cccccc',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(assignments)}
            style={{
              padding: '5px 16px',
              fontSize: 11,
              background: '#0078d4',
              border: '1px solid #0078d4',
              borderRadius: 2,
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Load {records.length} Model{records.length !== 1 ? 's' : ''}
          </button>
        </div>
      </div>
    </div>
  )
}
