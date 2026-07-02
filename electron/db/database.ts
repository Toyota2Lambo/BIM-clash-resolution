import path from 'path'
import fs from 'fs'
import { app } from 'electron'
import { applySchema } from './schema.js'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { Database } = require('node-sqlite3-wasm') as typeof import('node-sqlite3-wasm')

// One open database per project. Null when no project is open.
let _db: InstanceType<typeof Database> | null = null
let _dbPath: string | null = null

export function openProjectDb(cdpPath: string): InstanceType<typeof Database> {
  if (_db) closeProjectDb()

  const db = new Database(cdpPath)
  applySchema(db)

  _db = db
  _dbPath = cdpPath
  return db
}

export function getDb(): InstanceType<typeof Database> {
  if (!_db) throw new Error('No project database is open')
  return _db
}

export function getDbPath(): string | null {
  return _dbPath
}

export function closeProjectDb(): void {
  if (_db) {
    _db.close()
    _db = null
    _dbPath = null
  }
}

export function isProjectOpen(): boolean {
  return _db !== null
}

// Returns the default directory where .cdp files are stored
export function projectsDir(): string {
  const dir = path.join(app.getPath('documents'), 'ClashDetect', 'projects')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

// Returns the models subfolder for the currently open project
export function modelsDir(): string {
  if (!_dbPath) throw new Error('No project database is open')
  const dir = path.join(path.dirname(_dbPath), 'models')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}
