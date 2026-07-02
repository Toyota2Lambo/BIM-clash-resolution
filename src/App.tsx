import { useEffect, useState } from 'react'
import { Viewer3D } from '@/components/Viewer3D/Viewer3D'
import { Toolbar } from '@/components/Toolbar/Toolbar'
import { MenuBar } from '@/components/Toolbar/MenuBar'
import { LeftPanel } from '@/components/ModelTree/ModelTree'
import { BottomPanel } from '@/components/ClashPanel/ClashList'
import { StatusBar } from '@/components/StatusBar/StatusBar'
import { ProjectHub } from '@/features/project-management/ProjectHub'
import { useModels } from '@/features/model-management/useModels'
import { useSceneStore } from '@/store/sceneStore'
import type { ProjectSummary } from '@/features/project-management/useProject'

// Rendered once a project is open. Waits for the 3D scene to be ready
// before restoring persisted models from SQLite.
function WorkspaceShell({ revitAvailable }: { revitAvailable: boolean }) {
  const scene = useSceneStore((s) => s.scene)
  const { restoreModels } = useModels()

  useEffect(() => {
    if (scene) restoreModels()
  }, [scene]) // fires once after Viewer3D mounts and sets the scene

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: '#1e1e1e',
        color: '#cccccc',
        overflow: 'hidden',
      }}
    >
      <MenuBar />
      <Toolbar revitAvailable={revitAvailable} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <LeftPanel />

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            overflow: 'hidden',
          }}
        >
          {/* 3D viewport */}
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
            <Viewer3D />
          </div>

          {/* Clash Detective panel */}
          <BottomPanel />
        </div>
      </div>

      <StatusBar />
    </div>
  )
}

export default function App() {
  const [revitAvailable, setRevitAvailable] = useState(false)
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null)

  useEffect(() => {
    window.electronAPI?.detectRevit().then((result) => {
      setRevitAvailable(result !== null)
    })
  }, [])

  if (!activeProject) {
    return <ProjectHub onProjectOpened={setActiveProject} />
  }

  return <WorkspaceShell revitAvailable={revitAvailable} />
}
