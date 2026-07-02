export const DISCIPLINES = [
  { id: 'architectural', label: 'Architectural', color: '#94a3b8', abbr: 'ARCH' },
  { id: 'structural',    label: 'Structural',    color: '#f97316', abbr: 'STRUCT' },
  { id: 'mep',           label: 'MEP',           color: '#22c55e', abbr: 'MEP' },
  { id: 'civil',         label: 'Civil',         color: '#a78bfa', abbr: 'CIVIL' },
  { id: 'plant',         label: 'Plant',         color: '#f59e0b', abbr: 'PLANT' },
  { id: 'other',         label: 'Other',         color: '#4fc3f7', abbr: 'OTHER' },
] as const

export type DisciplineId = (typeof DISCIPLINES)[number]['id']

export const DISCIPLINE_COLOR: Record<string, string> = Object.fromEntries(
  DISCIPLINES.map((d) => [d.id, d.color])
)

export const DISCIPLINE_ABBR: Record<string, string> = Object.fromEntries(
  DISCIPLINES.map((d) => [d.id, d.abbr])
)
