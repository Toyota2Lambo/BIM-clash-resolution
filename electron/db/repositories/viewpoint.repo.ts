import { getDb } from '../database.js'

export interface ViewpointRow {
  id: string
  name: string
  camera: string          // JSON: { position, target, up }
  section_planes: string  // JSON array
  markup_ids: string      // JSON array
  linked_clash_id: string | null
  thumbnail: string | null
  created_at: number
}

export const viewpointRepo = {
  insert(row: ViewpointRow): void {
    getDb().run(
      `INSERT INTO viewpoints (id, name, camera, section_planes, markup_ids, linked_clash_id, thumbnail, created_at)
       VALUES (:id, :name, :camera, :section_planes, :markup_ids, :linked_clash_id, :thumbnail, :created_at)`,
      {
        ':id':              row.id,
        ':name':            row.name,
        ':camera':          row.camera,
        ':section_planes':  row.section_planes,
        ':markup_ids':      row.markup_ids,
        ':linked_clash_id': row.linked_clash_id ?? null,
        ':thumbnail':       row.thumbnail ?? null,
        ':created_at':      row.created_at,
      }
    )
  },

  listAll(): ViewpointRow[] {
    return getDb().all(
      `SELECT * FROM viewpoints ORDER BY created_at DESC`
    ) as unknown as ViewpointRow[]
  },

  findById(id: string): ViewpointRow | null {
    return getDb().get(
      `SELECT * FROM viewpoints WHERE id = :id`, { ':id': id }
    ) as ViewpointRow | null
  },

  rename(id: string, name: string): void {
    getDb().run(
      `UPDATE viewpoints SET name = :name WHERE id = :id`,
      { ':name': name, ':id': id }
    )
  },

  delete(id: string): void {
    getDb().run(`DELETE FROM viewpoints WHERE id = :id`, { ':id': id })
  },
}
