interface ElectronAPI {
  openIfcFile: () => Promise<string[] | null>
  openRvtFile: () => Promise<string | null>
  readFile: (filePath: string) => Promise<ArrayBuffer | null>
  detectRevit: () => Promise<{ version: string; path: string } | null>
  exportRvt: (filePath: string) => Promise<string | null>
  onRevitExportProgress: (cb: (msg: string) => void) => void
  runClashDetection: (payload: unknown) => Promise<import('@/store/clashStore').ClashResult[]>
  removeAllListeners: (channel: string) => void
}

interface Window {
  electronAPI?: ElectronAPI
}
