import type { IpcMain } from 'electron'
import { viewpointService, type CameraState } from '../services/viewpoint/viewpoint.service.js'

export function registerViewpointHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('viewpoint:save', (_e, name: string, camera: CameraState, linkedClashId?: string) =>
    viewpointService.save(name, camera, linkedClashId)
  )

  ipcMain.handle('viewpoint:list', () =>
    viewpointService.listAll()
  )

  ipcMain.handle('viewpoint:delete', (_e, id: string) =>
    viewpointService.delete(id)
  )

  ipcMain.handle('viewpoint:rename', (_e, id: string, name: string) =>
    viewpointService.rename(id, name)
  )
}
