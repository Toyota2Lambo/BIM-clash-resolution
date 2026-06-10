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

  // Utilities
  removeAllListeners: (channel: string) =>
    ipcRenderer.removeAllListeners(channel),
})
