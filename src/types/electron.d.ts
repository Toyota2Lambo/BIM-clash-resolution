interface ProjectSummary {
  id: string
  name: string
  description: string
  dbPath: string
  createdAt: number
  updatedAt: number
  lastOpenedAt: number
}

interface ModelRecord {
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

interface ElementPayload {
  id: number
  federatedId: string
  modelId: string
  globalId: string
  name: string
  type: string
  discipline: string
  properties: Record<string, unknown>
  bbox: { min: [number, number, number]; max: [number, number, number] }
}

interface BBoxRow {
  federated_id: string
  min_x: number; min_y: number; min_z: number
  max_x: number; max_y: number; max_z: number
}

interface ElectronAPI {
  // File operations
  openIfcFile: () => Promise<string[] | null>
  openRvtFile: () => Promise<string | null>
  readFile: (filePath: string) => Promise<ArrayBuffer | null>

  // Revit bridge
  detectRevit: () => Promise<{ version: string; path: string } | null>
  exportRvt: (filePath: string) => Promise<string | null>
  onRevitExportProgress: (cb: (msg: string) => void) => void

  // Clash engine
  runClashDetection: (payload: unknown) => Promise<import('@/store/clashStore').ClashResult[]>

  // Model management
  modelAddDialog:    ()                                                                    => Promise<ModelRecord[]>
  modelAddPath:      (filePath: string)                                                    => Promise<ModelRecord>
  modelList:         ()                                                                    => Promise<ModelRecord[]>
  modelRemove:       (id: string)                                                          => Promise<void>
  modelUpdateProps:  (id: string, props: { color?: string; visible?: boolean; discipline?: string }) => Promise<void>
  modelSaveElements: (elements: ElementPayload[])                                          => Promise<void>
  modelGetBBoxes:    (modelId: string)                                                     => Promise<BBoxRow[]>

  // Project management
  projectCreate:       (name: string, description?: string) => Promise<ProjectSummary>
  projectOpen:         (cdpPath: string) => Promise<ProjectSummary>
  projectOpenDialog:   () => Promise<ProjectSummary | null>
  projectClose:        () => Promise<void>
  projectListRecent:   () => Promise<ProjectSummary[]>
  projectRemoveRecent: (id: string) => Promise<void>
  projectCurrentPath:  () => Promise<string | null>
  projectIsOpen:       () => Promise<boolean>

  // Viewpoints
  viewpointSave:   (name: string, camera: { position: [number,number,number]; target: [number,number,number]; up: [number,number,number] }, linkedClashId?: string) => Promise<{ id: string; name: string; camera: unknown; createdAt: number }>
  viewpointList:   () => Promise<Array<{ id: string; name: string; camera: { position: [number,number,number]; target: [number,number,number]; up: [number,number,number] }; createdAt: number }>>
  viewpointDelete: (id: string) => Promise<void>
  viewpointRename: (id: string, name: string) => Promise<void>

  // Utilities
  removeAllListeners: (channel: string) => void
}

interface Window {
  electronAPI?: ElectronAPI
}
