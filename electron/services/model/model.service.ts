import path from 'path'
import fs from 'fs'
import { dialog } from 'electron'
import { modelsDir } from '../../db/database.js'
import { modelRepo } from '../../db/repositories/model.repo.js'

const MODEL_COLORS = ['#4fc3f7', '#81c784', '#ffb74d', '#f06292', '#ce93d8', '#80cbc4']

function generateId(): string {
  return crypto.randomUUID()
}

export interface ModelRecord {
  id: string
  name: string
  filePath: string
  format: string
  discipline: string
  color: string
  visible: boolean
  elementCount: number
  createdAt: number
}

export interface ElementPayload {
  id: number
  federatedId: string
  modelId: string
  globalId: string
  name: string
  type: string
  discipline: string
  properties: Record<string, unknown>
  bbox: {
    min: [number, number, number]
    max: [number, number, number]
  }
}

function toRecord(row: ReturnType<typeof modelRepo.findById>): ModelRecord | null {
  if (!row) return null
  return {
    id:           row.id,
    name:         row.name,
    filePath:     row.file_path,
    format:       row.format,
    discipline:   row.discipline,
    color:        row.color,
    visible:      row.visible === 1,
    elementCount: row.element_count,
    createdAt:    row.created_at,
  }
}

export const modelService = {
  // Pick and add one or more IFC files via native dialog
  async addFromDialog(): Promise<ModelRecord[]> {
    const result = await dialog.showOpenDialog({
      title: 'Add Models',
      filters: [
        { name: 'BIM Files', extensions: ['ifc', 'ifczip'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      properties: ['openFile', 'multiSelections'],
    })
    if (result.canceled || !result.filePaths.length) return []
    return Promise.all(result.filePaths.map((p) => modelService.addFromPath(p)))
  },

  // Add a model from an explicit file path (drag-drop or dialog)
  addFromPath(filePath: string): ModelRecord {
    const existingModels = modelRepo.listAll()
    const color = MODEL_COLORS[existingModels.length % MODEL_COLORS.length]
    const id    = generateId()
    const now   = Date.now()
    const ext   = path.extname(filePath).replace('.', '').toLowerCase()
    const name  = path.basename(filePath, path.extname(filePath))

    // Copy file into project models folder so the project is self-contained
    const destDir  = modelsDir()
    const destName = `${id}${path.extname(filePath)}`
    const destPath = path.join(destDir, destName)
    fs.copyFileSync(filePath, destPath)

    modelRepo.insert({
      id,
      name,
      file_path:     destPath,
      format:        ext,
      discipline:    'other',
      color,
      visible:       1,
      element_count: 0,
      created_at:    now,
    })

    return toRecord(modelRepo.findById(id))!
  },

  listAll(): ModelRecord[] {
    return modelRepo.listAll().map((row) => toRecord(row)!).filter(Boolean)
  },

  remove(id: string): void {
    const row = modelRepo.findById(id)
    if (!row) return
    modelRepo.delete(id)
    // Delete the copied file from the project models folder
    if (fs.existsSync(row.file_path)) {
      try { fs.unlinkSync(row.file_path) } catch { /* ignore */ }
    }
  },

  updateProps(id: string, props: { color?: string; visible?: boolean; discipline?: string }): void {
    modelRepo.updateProps(id, {
      color:      props.color,
      visible:    props.visible !== undefined ? (props.visible ? 1 : 0) : undefined,
      discipline: props.discipline,
    })
  },

  saveElements(elements: ElementPayload[]): void {
    if (!elements.length) return

    modelRepo.insertElements(elements.map((e) => ({
      id:           e.id,
      federated_id: e.federatedId,
      model_id:     e.modelId,
      global_id:    e.globalId,
      name:         e.name,
      type:         e.type,
      discipline:   e.discipline,
      properties:   JSON.stringify(e.properties),
    })))

    modelRepo.insertBBoxes(elements.map((e) => ({
      federated_id: e.federatedId,
      min_x: e.bbox.min[0],
      min_y: e.bbox.min[1],
      min_z: e.bbox.min[2],
      max_x: e.bbox.max[0],
      max_y: e.bbox.max[1],
      max_z: e.bbox.max[2],
    })))

    // Update element count on the model row
    const modelId = elements[0].modelId
    modelRepo.updateProps(modelId, { element_count: elements.length })
  },

  getBBoxes(modelId: string) {
    return modelRepo.listElementBBoxes(modelId)
  },
}
