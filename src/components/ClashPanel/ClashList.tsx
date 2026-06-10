import { useClashStore, type ClashStatus, type ClashResult } from '@/store/clashStore'
import { jsPDF } from 'jspdf'

const STATUS_COLORS: Record<ClashStatus, string> = {
  new: 'bg-red-500',
  active: 'bg-orange-500',
  reviewed: 'bg-yellow-500',
  approved: 'bg-green-500',
}

const STATUS_OPTIONS: ClashStatus[] = ['new', 'active', 'reviewed', 'approved']

export function ClashList() {
  const { clashes, selectedClashId, setSelectedClash, updateClashStatus } = useClashStore()

  const exportCsv = () => {
    const rows = [
      ['ID', 'Element A', 'Model A', 'Element B', 'Model B', 'Severity', 'Status', 'X', 'Y', 'Z'],
      ...clashes.map((c: ClashResult) => [
        c.id, c.elementA.name, c.elementA.modelId,
        c.elementB.name, c.elementB.modelId,
        c.severity, c.status,
        ...c.point.map((v: number) => v.toFixed(3)),
      ]),
    ]
    const csv = rows.map((r: string[]) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'clash_report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPdf = () => {
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('Clash Detection Report', 14, 20)
    doc.setFontSize(10)
    doc.text(`Total clashes: ${clashes.length}`, 14, 30)
    let y = 40
    clashes.forEach((c: ClashResult, i: number) => {
      if (y > 270) { doc.addPage(); y = 20 }
      doc.text(
        `${i + 1}. ${c.id} | ${c.elementA.name} × ${c.elementB.name} | ${c.severity} | ${c.status}`,
        14, y
      )
      y += 8
    })
    doc.save('clash_report.pdf')
  }

  if (clashes.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 text-xs">
        No clashes detected. Load 2 models and click Run Clash.
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#2a2a4a]">
        <span className="text-xs text-white font-medium">
          {clashes.length} Clash{clashes.length !== 1 ? 'es' : ''} Found
        </span>
        <div className="flex gap-2">
          <button onClick={exportCsv} className="text-[10px] text-gray-400 hover:text-white px-2 py-1 rounded hover:bg-[#2a2a4a]">
            Export CSV
          </button>
          <button onClick={exportPdf} className="text-[10px] text-gray-400 hover:text-white px-2 py-1 rounded hover:bg-[#2a2a4a]">
            Export PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-auto flex-1">
        <table className="w-full text-[11px]">
          <thead className="sticky top-0 bg-[#0f0f23]">
            <tr className="text-gray-400 text-left">
              <th className="px-3 py-1.5 font-medium">#</th>
              <th className="px-3 py-1.5 font-medium">Element A</th>
              <th className="px-3 py-1.5 font-medium">Element B</th>
              <th className="px-3 py-1.5 font-medium">Severity</th>
              <th className="px-3 py-1.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {clashes.map((clash: ClashResult, idx: number) => (
              <tr
                key={clash.id}
                onClick={() => setSelectedClash(clash.id === selectedClashId ? null : clash.id)}
                className={`cursor-pointer border-t border-[#1e1e3a] hover:bg-[#1e1e3a] transition-colors ${
                  clash.id === selectedClashId ? 'bg-[#1e1e3a] outline outline-1 outline-blue-500' : ''
                }`}
              >
                <td className="px-3 py-1.5 text-gray-500">{idx + 1}</td>
                <td className="px-3 py-1.5 text-gray-300 truncate max-w-[120px]">{clash.elementA.name}</td>
                <td className="px-3 py-1.5 text-gray-300 truncate max-w-[120px]">{clash.elementB.name}</td>
                <td className="px-3 py-1.5">
                  <span className={`px-1.5 py-0.5 rounded text-white text-[10px] ${clash.severity === 'hard' ? 'bg-red-600' : 'bg-yellow-600'}`}>
                    {clash.severity}
                  </span>
                </td>
                <td className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={clash.status}
                    onChange={(e) => updateClashStatus(clash.id, e.target.value as ClashStatus)}
                    className={`text-[10px] text-white rounded px-1 py-0.5 border-none outline-none cursor-pointer ${STATUS_COLORS[clash.status]}`}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s} className="bg-gray-800">{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
