import path from 'path'
import { getDb, projectsDir } from '../database.js'

export interface ProjectRow {
  id: string
  name: string
  description: string
  db_path: string
  created_at: number
  updated_at: number
  last_opened_at: number
}

// Recent-projects list is stored in a separate registry db in app data,
// not inside each project's .cdp. This lets us list projects without
// opening every file.
import { app } from 'electron'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { Database } = require('node-sqlite3-wasm') as typeof import('node-sqlite3-wasm')

function getRegistry(): InstanceType<typeof Database> {
  const registryPath = path.join(app.getPath('userData'), 'registry.db')
  const db = new Database(registryPath)
  db.exec(`
    CREATE TABLE IF NOT EXISTS recent_projects (
      id             TEXT PRIMARY KEY,
      name           TEXT NOT NULL,
      description    TEXT NOT NULL DEFAULT '',
      db_path        TEXT NOT NULL,
      created_at     INTEGER NOT NULL,
      updated_at     INTEGER NOT NULL,
      last_opened_at INTEGER NOT NULL
    );
  `)
  return db
}

export const projectRepo = {
  register(project: ProjectRow): void {
    const reg = getRegistry()
    try {
      reg.run(
        `INSERT OR REPLACE INTO recent_projects
         VALUES (:id, :name, :description, :db_path, :created_at, :updated_at, :last_opened_at)`,
        {
          ':id':             project.id,
          ':name':           project.name,
          ':description':    project.description,
          ':db_path':        project.db_path,
          ':created_at':     project.created_at,
          ':updated_at':     project.updated_at,
          ':last_opened_at': project.last_opened_at,
        }
      )
    } finally {
      reg.close()
    }
  },

  listRecent(limit = 20): ProjectRow[] {
    const reg = getRegistry()
    try {
      return reg.all(
        `SELECT * FROM recent_projects ORDER BY last_opened_at DESC LIMIT :limit`,
        { ':limit': limit }
      ) as unknown as ProjectRow[]
    } finally {
      reg.close()
    }
  },

  touchLastOpened(id: string): void {
    const reg = getRegistry()
    try {
      reg.run(
        `UPDATE recent_projects SET last_opened_at = :ts WHERE id = :id`,
        { ':ts': Date.now(), ':id': id }
      )
    } finally {
      reg.close()
    }
  },

  remove(id: string): void {
    const reg = getRegistry()
    try {
      reg.run(`DELETE FROM recent_projects WHERE id = :id`, { ':id': id })
    } finally {
      reg.close()
    }
  },

  // Read project meta from an open .cdp (used after opening a project)
  readMeta(): ProjectRow | null {
    const db = getDb()
    const id  = (db.get(`SELECT value FROM schema_meta WHERE key = 'project_id'`) as { value: string } | null)?.value
    const name = (db.get(`SELECT value FROM schema_meta WHERE key = 'project_name'`) as { value: string } | null)?.value
    const desc = (db.get(`SELECT value FROM schema_meta WHERE key = 'project_description'`) as { value: string } | null)?.value
    const createdAt = (db.get(`SELECT value FROM schema_meta WHERE key = 'created_at'`) as { value: string } | null)?.value
    if (!id || !name) return null
    return {
      id,
      name,
      description: desc ?? '',
      db_path: '',
      created_at: Number(createdAt ?? 0),
      updated_at: Date.now(),
      last_opened_at: Date.now(),
    }
  },

  saveMeta(project: Pick<ProjectRow, 'id' | 'name' | 'description' | 'created_at'>): void {
    const db = getDb()
    const entries: [string, string][] = [
      ['project_id',          project.id],
      ['project_name',        project.name],
      ['project_description', project.description],
      ['created_at',          String(project.created_at)],
    ]
    for (const [key, value] of entries) {
      db.run(
        `INSERT OR REPLACE INTO schema_meta VALUES (:k, :v)`,
        { ':k': key, ':v': value }
      )
    }
  },

  buildCdpPath(name: string, id: string): string {
    const safe = name.replace(/[^a-zA-Z0-9_\- ]/g, '_').trim()
    return path.join(projectsDir(), `${safe}-${id.slice(0, 8)}.cdp`)
  },
}
