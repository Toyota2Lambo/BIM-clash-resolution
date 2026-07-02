import type { IpcMain } from 'electron'
import { projectService } from '../services/project/project.service.js'

export function registerProjectHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('project:create', async (_e, name: string, description?: string) => {
    return projectService.create(name, description)
  })

  ipcMain.handle('project:open', async (_e, cdpPath: string) => {
    return projectService.open(cdpPath)
  })

  ipcMain.handle('project:open-dialog', async () => {
    return projectService.openWithDialog()
  })

  ipcMain.handle('project:close', () => {
    projectService.close()
  })

  ipcMain.handle('project:list-recent', () => {
    return projectService.listRecent()
  })

  ipcMain.handle('project:remove-recent', (_e, id: string) => {
    projectService.removeFromRecent(id)
  })

  ipcMain.handle('project:current-path', () => {
    return projectService.currentPath()
  })

  ipcMain.handle('project:is-open', () => {
    return projectService.isOpen()
  })
}
