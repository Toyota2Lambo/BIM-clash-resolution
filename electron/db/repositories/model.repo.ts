import { getDb } from '../database.js'

export interface ModelRow {
  id: string
  name: string
  file_path: string
  format: string
  discipline: string
  color: string
  visible: number   // SQLite stores booleans as 0/1
  element_count: number
  created_at: number
}

export interface ElementRow {
  id: number
  federated_id: string
  model_id: string
  global_id: string
  name: string
  type: string
  discipline: string
  properties: string  // JSON
}

export interface ElementBBoxRow {
  federated_id: string
  min_x: number
  min_y: number
  min_z: number
  max_x: number
  max_y: number
  max_z: number
}

export const modelRepo = {
  insert(row: ModelRow): void {
    getDb().run(
      `INSERT INTO models VALUES (:id, :name, :file_path, :format, :discipline, :color, :visible, :element_count, :created_at)`,
      {
        ':id':            row.id,
        ':name':          row.name,
        ':file_path':     row.file_path,
        ':format':        row.format,
        ':discipline':    row.discipline,
        ':color':         row.color,
        ':visible':       row.visible,
        ':element_count': row.element_count,
        ':created_at':    row.created_at,
      }
    )
  },

  findById(id: string): ModelRow | null {
    return getDb().get(`SELECT * FROM models WHERE id = :id`, { ':id': id }) as ModelRow | null
  },

  listAll(): ModelRow[] {
    return getDb().all(`SELECT * FROM models ORDER BY created_at ASC`) as unknown as ModelRow[]
  },

  updateProps(id: string, props: Partial<Pick<ModelRow, 'color' | 'visible' | 'discipline' | 'element_count'>>): void {
    const db = getDb()
    if (props.color       !== undefined) db.run(`UPDATE models SET color         = :v WHERE id = :id`, { ':v': props.color,       ':id': id })
    if (props.visible     !== undefined) db.run(`UPDATE models SET visible       = :v WHERE id = :id`, { ':v': props.visible,     ':id': id })
    if (props.discipline  !== undefined) db.run(`UPDATE models SET discipline    = :v WHERE id = :id`, { ':v': props.discipline,  ':id': id })
    if (props.element_count !== undefined) db.run(`UPDATE models SET element_count = :v WHERE id = :id`, { ':v': props.element_count, ':id': id })
  },

  delete(id: string): void {
    getDb().run(`DELETE FROM models WHERE id = :id`, { ':id': id })
  },

  // ── Elements ───────────────────────────────────────────────────────────────

  insertElements(elements: ElementRow[]): void {
    const db = getDb()
    const stmt = db.prepare(
      `INSERT OR REPLACE INTO elements
       (id, federated_id, model_id, global_id, name, type, discipline, properties)
       VALUES (:id, :federated_id, :model_id, :global_id, :name, :type, :discipline, :properties)`
    )
    for (const e of elements) {
      stmt.run({
        ':id':           e.id,
        ':federated_id': e.federated_id,
        ':model_id':     e.model_id,
        ':global_id':    e.global_id,
        ':name':         e.name,
        ':type':         e.type,
        ':discipline':   e.discipline,
        ':properties':   e.properties,
      })
    }
    stmt.finalize()
  },

  insertBBoxes(bboxes: ElementBBoxRow[]): void {
    const db = getDb()
    const stmt = db.prepare(
      `INSERT OR REPLACE INTO elements_bbox
       (federated_id, min_x, min_y, min_z, max_x, max_y, max_z)
       VALUES (:federated_id, :min_x, :min_y, :min_z, :max_x, :max_y, :max_z)`
    )
    for (const b of bboxes) {
      stmt.run({
        ':federated_id': b.federated_id,
        ':min_x': b.min_x,
        ':min_y': b.min_y,
        ':min_z': b.min_z,
        ':max_x': b.max_x,
        ':max_y': b.max_y,
        ':max_z': b.max_z,
      })
    }
    stmt.finalize()
  },

  listElementBBoxes(modelId: string): ElementBBoxRow[] {
    return getDb().all(
      `SELECT eb.* FROM elements_bbox eb
       JOIN elements e ON e.federated_id = eb.federated_id
       WHERE e.model_id = :model_id`,
      { ':model_id': modelId }
    ) as unknown as ElementBBoxRow[]
  },

  deleteElements(modelId: string): void {
    getDb().run(
      `DELETE FROM elements WHERE model_id = :model_id`,
      { ':model_id': modelId }
    )
  },
}
