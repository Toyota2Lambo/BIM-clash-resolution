import type { IpcMain } from 'electron'
import { modelService, type ElementPayload } from '../services/model/model.service.js'

export function registerModelHandlers(ipcMain: IpcMain): void {
  // Open dialog and add one or more model files to the project
  ipcMain.handle('model:add-dialog', async () => {
    return modelService.addFromDialog()
  })

  // Add a model from an explicit file path (e.g. drag-drop delivers the path via preload)
  ipcMain.handle('model:add-path', async (_e, filePath: string) => {
    return modelService.addFromPath(filePath)
  })

  // List all models persisted in the current project
  ipcMain.handle('model:list', () => {
    return modelService.listAll()
  })

  // Remove a model and its elements from the project
  ipcMain.handle('model:remove', (_e, id: string) => {
    modelService.remove(id)
  })

  // Update color, visibility, or discipline for a model
  ipcMain.handle('model:update-props', (_e, id: string, props: {
    color?: string
    visible?: boolean
    discipline?: string
  }) => {
    modelService.updateProps(id, props)
  })

  // Persist extracted elements and bounding boxes after IFC parsing
  ipcMain.handle('model:save-elements', (_e, elements: ElementPayload[]) => {
    modelService.saveElements(elements)
  })

  // Retrieve bounding boxes for a model (used by clash engine)
  ipcMain.handle('model:get-bboxes', (_e, modelId: string) => {
    return modelService.getBBoxes(modelId)
  })
}
