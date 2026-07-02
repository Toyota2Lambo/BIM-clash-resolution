import { viewpointRepo } from '../../db/repositories/viewpoint.repo.js'

function generateId(): string {
  return crypto.randomUUID()
}

export interface CameraState {
  position: [number, number, number]
  target: [number, number, number]
  up: [number, number, number]
}

export interface ViewpointRecord {
  id: string
  name: string
  camera: CameraState
  linkedClashId: string | null
  createdAt: number
}

function toRecord(row: ReturnType<typeof viewpointRepo.findById>): ViewpointRecord | null {
  if (!row) return null
  return {
    id:            row.id,
    name:          row.name,
    camera:        JSON.parse(row.camera) as CameraState,
    linkedClashId: row.linked_clash_id,
    createdAt:     row.created_at,
  }
}

export const viewpointService = {
  save(name: string, camera: CameraState, linkedClashId?: string): ViewpointRecord {
    const id  = generateId()
    const now = Date.now()
    viewpointRepo.insert({
      id,
      name,
      camera:         JSON.stringify(camera),
      section_planes: '[]',
      markup_ids:     '[]',
      linked_clash_id: linkedClashId ?? null,
      thumbnail:      null,
      created_at:     now,
    })
    return toRecord(viewpointRepo.findById(id))!
  },

  listAll(): ViewpointRecord[] {
    return viewpointRepo.listAll().map((r) => toRecord(r)!).filter(Boolean)
  },

  delete(id: string): void {
    viewpointRepo.delete(id)
  },

  rename(id: string, name: string): void {
    viewpointRepo.rename(id, name)
  },
}
