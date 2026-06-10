import type { IpcMain } from 'electron'
import { execFile } from 'child_process'
import fs from 'fs'
import path from 'path'
import os from 'os'

const REVIT_REGISTRY_KEYS = [
  'HKLM\\SOFTWARE\\Autodesk\\Revit\\2025',
  'HKLM\\SOFTWARE\\Autodesk\\Revit\\2024',
  'HKLM\\SOFTWARE\\Autodesk\\Revit\\2023',
  'HKLM\\SOFTWARE\\Autodesk\\Revit\\2022',
]

async function detectRevitInstallation(): Promise<{ version: string; path: string } | null> {
  if (process.platform !== 'win32') return null

  for (const key of REVIT_REGISTRY_KEYS) {
    try {
      const result = await new Promise<string>((resolve, reject) => {
        execFile('reg', ['query', key, '/v', 'InstallPath'], (err, stdout) => {
          if (err) reject(err)
          else resolve(stdout)
        })
      })
      const match = result.match(/InstallPath\s+REG_SZ\s+(.+)/)
      if (match) {
        const version = key.split('\\').pop()!
        return { version, path: match[1].trim() }
      }
    } catch {
      // key not found, try next
    }
  }
  return null
}

export function registerRevitBridge(ipcMain: IpcMain) {
  ipcMain.handle('revit:detect', async () => {
    return await detectRevitInstallation()
  })

  ipcMain.handle('revit:export', async (event, rvtPath: string) => {
    const revit = await detectRevitInstallation()
    if (!revit) throw new Error('Revit not found on this machine.')

    const exportDir = path.join(os.homedir(), 'AppData', 'Roaming', 'ClashDetect', 'exports')
    fs.mkdirSync(exportDir, { recursive: true })

    const baseName = path.basename(rvtPath, '.rvt')
    const outputIfc = path.join(exportDir, `${baseName}.ifc`)

    // Journal file triggers Revit export via ClashDetect add-in command
    const journalContent = `' Dim Jrn
Set Jrn = CrsJournalScript
Jrn.RibbonEvent "TabActivated:ClashDetect"
Jrn.RibbonEvent "Execute external command:CustomCtrl_%CustomCtrl_%ClashDetect%Export Model:ClashDetect.ExportCommand"
`
    const journalPath = path.join(exportDir, `export_${Date.now()}.txt`)
    fs.writeFileSync(journalPath, journalContent)

    const revitExe = path.join(revit.path, 'Revit.exe')

    event.sender.send('revit:export-progress', 'Launching Revit for export...')

    return new Promise<string>((resolve, reject) => {
      execFile(revitExe, [rvtPath, '/journal', journalPath], { timeout: 120000 }, (err) => {
        if (err && !fs.existsSync(outputIfc)) {
          reject(new Error(`Revit export failed: ${err.message}`))
        } else if (fs.existsSync(outputIfc)) {
          event.sender.send('revit:export-progress', 'Export complete.')
          resolve(outputIfc)
        } else {
          reject(new Error('Export completed but IFC file not found.'))
        }
      })
    })
  })
}
