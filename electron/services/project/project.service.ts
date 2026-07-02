import { dialog } from 'electron'
import fs from 'fs'
import { openProjectDb, closeProjectDb, getDbPath, isProjectOpen } from '../../db/database.js'
import { projectRepo, type ProjectRow } from '../../db/repositories/project.repo.js'

function generateId(): string {
  return crypto.randomUUID()
}

export interface ProjectSummary {
  id: string
  name: string
  description: string
  dbPath: string
  createdAt: number
  updatedAt: number
  lastOpenedAt: number
}

function toSummary(row: ProjectRow): ProjectSummary {
  return {
    id:           row.id,
    name:         row.name,
    description:  row.description,
    dbPath:       row.db_path,
    createdAt:    row.created_at,
    updatedAt:    row.updated_at,
    lastOpenedAt: row.last_opened_at,
  }
}

export const projectService = {
  create(name: string, description = ''): ProjectSummary {
    const id      = generateId()
    const now     = Date.now()
    const cdpPath = projectRepo.buildCdpPath(name, id)

    openProjectDb(cdpPath)
    projectRepo.saveMeta({ id, name, description, created_at: now })

    const summary: ProjectSummary = {
      id,
      name,
      description,
      dbPath:       cdpPath,
      createdAt:    now,
      updatedAt:    now,
      lastOpenedAt: now,
    }

    projectRepo.register({
      id,
      name,
      description,
      db_path:        cdpPath,
      created_at:     now,
      updated_at:     now,
      last_opened_at: now,
    })

    return summary
  },

  open(cdpPath: string): ProjectSummary {
    if (!fs.existsSync(cdpPath)) {
      throw new Error(`Project file not found: ${cdpPath}`)
    }

    openProjectDb(cdpPath)
    const meta = projectRepo.readMeta()
    if (!meta) throw new Error('Invalid project file — missing metadata')

    const summary = toSummary({ ...meta, db_path: cdpPath })
    projectRepo.register({ ...meta, db_path: cdpPath, last_opened_at: Date.now() })
    projectRepo.touchLastOpened(meta.id)

    return summary
  },

  async openWithDialog(): Promise<ProjectSummary | null> {
    const result = await dialog.showOpenDialog({
      title: 'Open ClashDetect Project',
      filters: [{ name: 'ClashDetect Project', extensions: ['cdp'] }],
      properties: ['openFile'],
    })
    if (result.canceled || !result.filePaths[0]) return null
    return projectService.open(result.filePaths[0])
  },

  close(): void {
    closeProjectDb()
  },

  listRecent(): ProjectSummary[] {
    return projectRepo
      .listRecent()
      .filter((r) => fs.existsSync(r.db_path))
      .map(toSummary)
  },

  removeFromRecent(id: string): void {
    projectRepo.remove(id)
  },

  currentPath(): string | null {
    return getDbPath()
  },

  isOpen(): boolean {
    return isProjectOpen()
  },
}
