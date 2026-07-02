import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  openIfcFile: () => ipcRenderer.invoke('file:open-ifc'),
  openRvtFile: () => ipcRenderer.invoke('file:open-rvt'),
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),

  // Revit bridge
  detectRevit: () => ipcRenderer.invoke('revit:detect'),
  exportRvt: (filePath: string) => ipcRenderer.invoke('revit:export', filePath),
  onRevitExportProgress: (cb: (msg: string) => void) =>
    ipcRenderer.on('revit:export-progress', (_e, msg) => cb(msg)),

  // Clash engine
  runClashDetection: (payload: unknown) =>
    ipcRenderer.invoke('clash:run', payload),

  // Model management
  modelAddDialog:   ()                                                        => ipcRenderer.invoke('model:add-dialog'),
  modelAddPath:     (filePath: string)                                        => ipcRenderer.invoke('model:add-path', filePath),
  modelList:        ()                                                        => ipcRenderer.invoke('model:list'),
  modelRemove:      (id: string)                                              => ipcRenderer.invoke('model:remove', id),
  modelUpdateProps: (id: string, props: { color?: string; visible?: boolean; discipline?: string }) => ipcRenderer.invoke('model:update-props', id, props),
  modelSaveElements:(elements: unknown[])                                     => ipcRenderer.invoke('model:save-elements', elements),
  modelGetBBoxes:   (modelId: string)                                         => ipcRenderer.invoke('model:get-bboxes', modelId),

  // Project management
  projectCreate:       (name: string, description?: string) => ipcRenderer.invoke('project:create', name, description),
  projectOpen:         (cdpPath: string)                    => ipcRenderer.invoke('project:open', cdpPath),
  projectOpenDialog:   ()                                   => ipcRenderer.invoke('project:open-dialog'),
  projectClose:        ()                                   => ipcRenderer.invoke('project:close'),
  projectListRecent:   ()                                   => ipcRenderer.invoke('project:list-recent'),
  projectRemoveRecent: (id: string)                         => ipcRenderer.invoke('project:remove-recent', id),
  projectCurrentPath:  ()                                   => ipcRenderer.invoke('project:current-path'),
  projectIsOpen:       ()                                   => ipcRenderer.invoke('project:is-open'),

  // Viewpoints
  viewpointSave:   (name: string, camera: unknown, linkedClashId?: string) => ipcRenderer.invoke('viewpoint:save', name, camera, linkedClashId),
  viewpointList:   ()                    => ipcRenderer.invoke('viewpoint:list'),
  viewpointDelete: (id: string)          => ipcRenderer.invoke('viewpoint:delete', id),
  viewpointRename: (id: string, name: string) => ipcRenderer.invoke('viewpoint:rename', id, name),

  // Utilities
  removeAllListeners: (channel: string) =>
    ipcRenderer.removeAllListeners(channel),
})
