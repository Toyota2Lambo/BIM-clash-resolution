import { useState } from 'react'
import { useClashStore, type ClashStatus, type ClashResult } from '@/store/clashStore'
import { jsPDF } from 'jspdf'

// ─── Status config (matches Navisworks dot colors) ───────────────────────────

const STATUS_CFG: Record<ClashStatus, { color: string; label: string }> = {
  new:      { color: '#e51400', label: 'New' },
  active:   { color: '#ca5100', label: 'Active' },
  reviewed: { color: '#0078d4', label: 'Reviewed' },
  approved: { color: '#16825d', label: 'Approved' },
}
const STATUS_OPTIONS = Object.keys(STATUS_CFG) as ClashStatus[]

// ─── Tiny helpers ─────────────────────────────────────────────────────────────

function StatusDot({ status }: { status: ClashStatus }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: STATUS_CFG[status]?.color ?? '#666',
        flexShrink: 0,
      }}
    />
  )
}

function PanelTab({ label, active, onClick, badge }: { label: string; active: boolean; onClick: () => void; badge?: number }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '3px 12px',
        fontSize: 11,
        color: active ? '#fff' : '#858585',
        background: active ? '#252526' : 'transparent',
        border: 'none',
        borderBottom: `2px solid ${active ? '#0078d4' : 'transparent'}`,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        flexShrink: 0,
      }}
    >
      {label}
      {badge !== undefined && badge > 0 && (
        <span style={{ background: '#e51400', color: '#fff', borderRadius: 8, padding: '0 5px', fontSize: 9, fontWeight: 700, lineHeight: '14px' }}>
          {badge}
        </span>
      )}
    </button>
  )
}

function SmBtn({ label, onClick, disabled }: { label: string; onClick?: () => void; disabled?: boolean }) {
  const [h, setH] = useState(false)
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        padding: '2px 8px',
        fontSize: 10,
        color: disabled ? '#444' : h ? '#fff' : '#cccccc',
        background: h && !disabled ? '#3e3e3e' : 'transparent',
        border: '1px solid',
        borderColor: h && !disabled ? '#555' : '#3e3e3e',
        borderRadius: 2,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </button>
  )
}

// ─── Export helpers ───────────────────────────────────────────────────────────

function exportCsv(clashes: ClashResult[]) {
  const rows = [
    ['#', 'Name', 'Status', 'Element A', 'Model A', 'Element B', 'Model B', 'Severity', 'X', 'Y', 'Z'],
    ...clashes.map((c, i) => [
      String(i + 1), c.id, c.status,
      c.elementA.name, c.elementA.modelId,
      c.elementB.name, c.elementB.modelId,
      c.severity,
      ...c.point.map((v) => v.toFixed(3)),
    ]),
  ]
  const csv = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = 'clash_report.csv'; a.click()
  URL.revokeObjectURL(url)
}

function exportHtml(clashes: ClashResult[]) {
  const counts = (s: ClashStatus) => clashes.filter((c) => c.status === s).length
  const rows = clashes.map((c, i) => `
    <tr>
      <td>${i + 1}</td><td>${c.id}</td>
      <td style="color:${STATUS_CFG[c.status]?.color}">${STATUS_CFG[c.status]?.label}</td>
      <td>${c.elementA.name}</td><td>${c.elementB.name}</td>
      <td>${c.severity}</td>
      <td>${c.point.map((v) => v.toFixed(2)).join(', ')}</td>
    </tr>`).join('')
  const html = `<!DOCTYPE html><html><head><title>Clash Report</title>
  <style>body{font-family:Arial,sans-serif;padding:20px;background:#fff}
  h1{color:#333}table{border-collapse:collapse;width:100%}
  th{background:#2b2b2b;color:#fff;padding:8px;text-align:left}
  td{padding:6px 8px;border-bottom:1px solid #eee}
  .stats{display:flex;gap:20px;margin:12px 0;font-size:14px}
  .stat{text-align:center}.stat b{display:block;font-size:22px}</style></head>
  <body><h1>Clash Detection Report</h1>
  <div class="stats">
    <div class="stat"><b>${clashes.length}</b>Total</div>
    <div class="stat" style="color:#e51400"><b>${counts('new')}</b>New</div>
    <div class="stat" style="color:#ca5100"><b>${counts('active')}</b>Active</div>
    <div class="stat" style="color:#0078d4"><b>${counts('reviewed')}</b>Reviewed</div>
    <div class="stat" style="color:#16825d"><b>${counts('approved')}</b>Approved</div>
  </div>
  <table><tr><th>#</th><th>Name</th><th>Status</th><th>Element A</th><th>Element B</th><th>Severity</th><th>Point</th></tr>
  ${rows}</table></body></html>`
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = 'clash_report.html'; a.click()
  URL.revokeObjectURL(url)
}

function exportPdf(clashes: ClashResult[]) {
  const doc = new jsPDF()
  doc.setFontSize(16); doc.text('Clash Detection Report', 14, 20)
  doc.setFontSize(10); doc.text(`Total: ${clashes.length}`, 14, 30)
  let y = 40
  clashes.forEach((c, i) => {
    if (y > 270) { doc.addPage(); y = 20 }
    doc.text(`${i + 1}. ${c.id}  |  ${c.elementA.name} × ${c.elementB.name}  |  ${c.severity}  |  ${c.status}`, 14, y)
    y += 8
  })
  doc.save('clash_report.pdf')
}

// ─── Test group summary row ───────────────────────────────────────────────────

function TestGroupRow({ label, clashes }: { label: string; clashes: ClashResult[] }) {
  const [open, setOpen] = useState(true)
  const counts = (s: ClashStatus) => clashes.filter((c) => c.status === s).length
  const closed = counts('approved')
  const total  = clashes.length

  return (
    <div
      style={{ borderBottom: '1px solid #3e3e3e', cursor: 'pointer' }}
      onClick={() => setOpen((v) => !v)}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '4px 8px',
          background: '#2d2d2d',
          gap: 6,
          fontSize: 11,
          color: '#cccccc',
        }}
      >
        <span style={{ color: '#666', fontSize: 9 }}>{open ? '▼' : '▶'}</span>
        <span style={{ fontWeight: 600, flex: 1 }}>{label}</span>

        {/* Stats chips */}
        {([['Total', total, '#cccccc'], ['New', counts('new'), '#e51400'], ['Active', counts('active'), '#ca5100'],
           ['Reviewed', counts('reviewed'), '#0078d4'], ['Approved', counts('approved'), '#16825d']] as const).map(([name, val, col]) => (
          <span key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 38 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: col }}>{val}</span>
            <span style={{ fontSize: 8, color: '#666' }}>{name}</span>
          </span>
        ))}

        <span style={{ fontSize: 9, color: '#555', marginLeft: 4 }}>
          Open: {total - closed} · Closed: {closed}
        </span>
      </div>
    </div>
  )
}

// ─── Results table ────────────────────────────────────────────────────────────

function ResultsTable({ onFocus }: { onFocus: (id: string) => void }) {
  const { clashes, selectedClashId, setSelectedClash, updateClashStatus } = useClashStore()

  if (clashes.length === 0) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: 11, gap: 6 }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3e3e3e" strokeWidth="1.4">
          <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        No clashes detected — load 2+ models and click Run Clash.
      </div>
    )
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr style={{ background: '#2d2d2d', position: 'sticky', top: 0, zIndex: 1 }}>
            {['', '#', 'Name', 'Status', 'Element A', 'Element B', 'Severity'].map((h) => (
              <th key={h} style={{ padding: '4px 6px', textAlign: 'left', fontWeight: 600, color: '#666', fontSize: 10, borderBottom: '1px solid #3e3e3e', whiteSpace: 'nowrap' }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {clashes.map((c: ClashResult, idx: number) => {
            const sel = c.id === selectedClashId
            return (
              <tr
                key={c.id}
                onClick={() => { setSelectedClash(sel ? null : c.id); if (!sel) onFocus(c.id) }}
                style={{ background: sel ? '#094771' : 'transparent', cursor: 'pointer', borderBottom: '1px solid #2a2a2a' }}
                onMouseOver={(e) => { if (!sel) e.currentTarget.style.background = '#2a2d2e' }}
                onMouseOut={(e) => { if (!sel) e.currentTarget.style.background = 'transparent' }}
              >
                <td style={{ padding: '3px 6px', width: 14 }}><StatusDot status={c.status} /></td>
                <td style={{ padding: '3px 6px', color: '#555', fontSize: 10 }}>{idx + 1}</td>
                <td style={{ padding: '3px 6px', color: '#999', whiteSpace: 'nowrap' }}>{c.id}</td>
                <td style={{ padding: '3px 6px' }} onClick={(e) => e.stopPropagation()}>
                  <select
                    value={c.status}
                    onChange={(e) => updateClashStatus(c.id, e.target.value as ClashStatus)}
                    style={{ background: '#333', color: STATUS_CFG[c.status]?.color, border: '1px solid #3e3e3e', borderRadius: 2, fontSize: 10, padding: '1px 4px', cursor: 'pointer', outline: 'none' }}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s} style={{ background: '#2b2b2b', color: STATUS_CFG[s].color }}>{STATUS_CFG[s].label}</option>
                    ))}
                  </select>
                </td>
                <td style={{ padding: '3px 6px', color: '#cccccc', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.elementA.name}>
                  {c.elementA.name}
                </td>
                <td style={{ padding: '3px 6px', color: '#cccccc', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.elementB.name}>
                  {c.elementB.name}
                </td>
                <td style={{ padding: '3px 6px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: c.severity === 'hard' ? '#e51400' : '#ca5100' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.severity === 'hard' ? '#e51400' : '#ca5100', display: 'inline-block' }} />
                    {c.severity === 'hard' ? 'Hard' : 'Soft'}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ─── Right-side settings panel (Highlighting / Isolation / Viewpoint) ─────────

function SidePanel({ onFocusClash }: { onFocusClash: () => void }) {
  const { selectedClashId } = useClashStore()
  const [dimOther, setDimOther] = useState(false)

  return (
    <div
      style={{
        width: 180,
        flexShrink: 0,
        borderLeft: '1px solid #3e3e3e',
        background: '#1e1e1e',
        display: 'flex',
        flexDirection: 'column',
        fontSize: 10,
        color: '#cccccc',
        overflowY: 'auto',
      }}
    >
      {/* Highlighting */}
      <Section title="Highlighting">
        <div style={{ display: 'flex', gap: 6, marginBottom: 5 }}>
          <ColorSwatch label="Item 1" color="#e51400" />
          <ColorSwatch label="Item 2" color="#22c55e" />
        </div>
        <CheckRow label="Use item colors" />
        <CheckRow label="Highlight all clashes" />
      </Section>

      {/* Isolation */}
      <Section title="Isolation">
        <div style={{ display: 'flex', gap: 4, marginBottom: 5 }}>
          <SmBtn label="Dim Other" onClick={() => setDimOther((v) => !v)} />
          <SmBtn label="Hide Other" />
        </div>
        <CheckRow label="Transparent dimming" checked={dimOther} />
        <CheckRow label="Auto reveal" />
      </Section>

      {/* Viewpoint */}
      <Section title="Viewpoint">
        <div style={{ marginBottom: 5 }}>
          <select style={{ background: '#333', color: '#ccc', border: '1px solid #3e3e3e', borderRadius: 2, fontSize: 10, padding: '2px 6px', width: '100%' }}>
            <option>Auto-update</option>
            <option>Manual</option>
          </select>
        </div>
        <CheckRow label="Animate transitions" />
        <button
          onClick={onFocusClash}
          disabled={!selectedClashId}
          style={{
            width: '100%',
            padding: '4px',
            marginTop: 4,
            background: selectedClashId ? '#0078d4' : '#333',
            color: selectedClashId ? '#fff' : '#555',
            border: 'none',
            borderRadius: 2,
            cursor: selectedClashId ? 'pointer' : 'not-allowed',
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          Focus on Clash
        </button>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ borderBottom: '1px solid #2a2a2a', padding: '6px 8px' }}>
      <div style={{ fontSize: 9, color: '#555', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 5, fontWeight: 600 }}>{title}</div>
      {children}
    </div>
  )
}

function ColorSwatch({ label, color }: { label: string; color: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <div style={{ width: 28, height: 14, background: color, border: '1px solid #555', borderRadius: 1 }} />
      <span style={{ fontSize: 9, color: '#666' }}>{label}</span>
    </div>
  )
}

function CheckRow({ label, checked }: { label: string; checked?: boolean }) {
  const [val, setVal] = useState(checked ?? false)
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3, cursor: 'pointer', fontSize: 10, color: '#999' }}>
      <input type="checkbox" checked={val} onChange={(e) => setVal(e.target.checked)} style={{ accentColor: '#0078d4' }} />
      {label}
    </label>
  )
}

// ─── BottomPanel (main export) ────────────────────────────────────────────────

export function BottomPanel() {
  const [tab, setTab] = useState<'results' | 'sets' | 'find'>('results')
  const { clashes, selectedClashId } = useClashStore()

  const handleFocusClash = () => {
    if (selectedClashId) document.dispatchEvent(new CustomEvent('focus-clash', { detail: selectedClashId }))
  }

  // Build test groups from clashes (group by modelA + modelB pair)
  const testGroups: Array<{ label: string; clashes: ClashResult[] }> = []
  const seen = new Set<string>()
  for (const c of clashes) {
    const key = `${c.elementA.modelId}__${c.elementB.modelId}`
    if (!seen.has(key)) {
      seen.add(key)
      const groupClashes = clashes.filter(
        (x) => x.elementA.modelId === c.elementA.modelId && x.elementB.modelId === c.elementB.modelId
      )
      testGroups.push({ label: `${c.elementA.modelId} vs ${c.elementB.modelId}`, clashes: groupClashes })
    }
  }

  return (
    <div
      style={{
        height: 260,
        background: '#252526',
        borderTop: '1px solid #3e3e3e',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
      }}
    >
      {/* Tab strip + export toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', background: '#2d2d2d', borderBottom: '1px solid #3e3e3e', flexShrink: 0 }}>
        <PanelTab label="Clash Detective" active={tab === 'results'} onClick={() => setTab('results')} badge={clashes.length} />
        <PanelTab label="Sets" active={tab === 'sets'} onClick={() => setTab('sets')} />
        <PanelTab label="Find Items" active={tab === 'find'} onClick={() => setTab('find')} />
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 4, padding: '0 8px' }}>
          <SmBtn label="CSV" onClick={() => exportCsv(clashes)} disabled={clashes.length === 0} />
          <SmBtn label="HTML" onClick={() => exportHtml(clashes)} disabled={clashes.length === 0} />
          <SmBtn label="PDF" onClick={() => exportPdf(clashes)} disabled={clashes.length === 0} />
        </div>
      </div>

      {tab === 'results' && (
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Main area: test group + results */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Inner toolbar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 8px', background: '#2a2a2a', borderBottom: '1px solid #3e3e3e', flexShrink: 0 }}>
              <SmBtn label="Re-run Test" disabled={clashes.length === 0} onClick={() => document.dispatchEvent(new CustomEvent('run-clash'))} />
              <SmBtn label="Reset All" disabled={clashes.length === 0} />
              <span style={{ marginLeft: 'auto', fontSize: 10, color: '#555' }}>
                {clashes.length} clash{clashes.length !== 1 ? 'es' : ''}
              </span>
            </div>

            {/* Test group rows */}
            {testGroups.map((g, i) => (
              <TestGroupRow key={i} label={g.label} clashes={g.clashes} />
            ))}

            {/* Individual results */}
            <ResultsTable onFocus={(id) => document.dispatchEvent(new CustomEvent('focus-clash', { detail: id }))} />
          </div>

          {/* Right-side Highlighting / Isolation / Viewpoint panel */}
          <SidePanel onFocusClash={handleFocusClash} />
        </div>
      )}

      {tab === 'sets' && (
        <div style={{ padding: '10px 12px', color: '#555', fontSize: 11 }}>
          Selection Sets — coming soon.
        </div>
      )}
      {tab === 'find' && (
        <div style={{ padding: '10px 12px', color: '#555', fontSize: 11 }}>
          Find Items — coming soon.
        </div>
      )}
    </div>
  )
}

export { BottomPanel as ClashList }
