import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import { registerFileHandlers } from './ipc/fileHandler.js'
import { registerRevitBridge } from './ipc/revitBridge.js'
import { registerClashEngine } from './ipc/clashEngine.js'
import { registerProjectHandlers } from './ipc/project.ipc.js'
import { registerModelHandlers } from './ipc/model.ipc.js'
import { registerViewpointHandlers } from './ipc/viewpoint.ipc.js'

const isDev = process.env.NODE_ENV === 'development'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#1a1a2e',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#1a1a2e',
      symbolColor: '#ffffff',
      height: 32,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  registerFileHandlers(ipcMain, dialog)
  registerRevitBridge(ipcMain)
  registerClashEngine(ipcMain)
  registerProjectHandlers(ipcMain)
  registerModelHandlers(ipcMain)
  registerViewpointHandlers(ipcMain)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
