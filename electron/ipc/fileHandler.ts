import type { IpcMain, Dialog } from 'electron'
import fs from 'fs'

export function registerFileHandlers(ipcMain: IpcMain, dialog: Dialog) {
  ipcMain.handle('file:open-ifc', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Open IFC File',
      filters: [
        { name: 'IFC Files', extensions: ['ifc', 'ifczip'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      properties: ['openFile', 'multiSelections'],
    })
    if (result.canceled) return null
    return result.filePaths
  })

  ipcMain.handle('file:open-rvt', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Open Revit File',
      filters: [{ name: 'Revit Files', extensions: ['rvt'] }],
      properties: ['openFile'],
    })
    if (result.canceled) return null
    return result.filePaths[0]
  })

  ipcMain.handle('file:read', async (_event, filePath: string) => {
    const buffer = fs.readFileSync(filePath)
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
  })
}
