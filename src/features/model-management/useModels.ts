import { useCallback } from 'react'
import { useModelStore } from '@/store/modelStore'
import { useIfcLoader } from '@/components/Viewer3D/useIfcLoader'
import { useSceneStore } from '@/store/sceneStore'
import { DISCIPLINE_COLOR } from './disciplines'

// useModels is the single entry-point for all model operations.
// It coordinates three concerns:
//   1. SQLite persistence via IPC (model:*)
//   2. Zustand in-memory state (modelStore)
//   3. Three.js scene loading via useIfcLoader

export function useModels() {
  const scene     = useSceneStore((s) => s.scene)
  const { loadIfc }    = useIfcLoader(scene)
  const modelStore     = useModelStore()
  const api            = window.electronAPI!

  // Load persisted models from the current project into the viewer.
  // Call this once after a project is opened.
  const restoreModels = useCallback(async () => {
    const records = await api.modelList()
    for (const record of records) {
      const buffer = await api.readFile(record.filePath)
      if (!buffer) continue
      await loadIfc(record.name, buffer, {
        id:         record.id,
        color:      record.color,
        visible:    record.visible,
        discipline: record.discipline,
      })
    }
  }, [api, loadIfc])

  // Open native file dialog, copy files into project, load into viewer.
  const addModelsFromDialog = useCallback(async () => {
    const records = await api.modelAddDialog()
    for (const record of records) {
      const buffer = await api.readFile(record.filePath)
      if (!buffer) continue
      await loadIfc(record.name, buffer, {
        id:         record.id,
        color:      record.color,
        visible:    record.visible,
        discipline: record.discipline,
      })
    }
    return records
  }, [api, loadIfc])

  // Add a model from a file path (e.g. drag-drop).
  const addModelFromPath = useCallback(async (filePath: string) => {
    const record = await api.modelAddPath(filePath)
    const buffer = await api.readFile(record.filePath)
    if (!buffer) return null
    await loadIfc(record.name, buffer, {
      id:         record.id,
      color:      record.color,
      visible:    record.visible,
      discipline: record.discipline,
    })
    return record
  }, [api, loadIfc])

  // Remove a model from the project and viewer.
  const removeModel = useCallback(async (id: string) => {
    await api.modelRemove(id)
    modelStore.removeModel(id)
  }, [api, modelStore])

  // Toggle visibility — updates SQLite and Zustand.
  const toggleVisibility = useCallback(async (id: string) => {
    const model = modelStore.models.find((m) => m.id === id)
    if (!model) return
    const next = !model.visible
    await api.modelUpdateProps(id, { visible: next })
    modelStore.toggleModelVisibility(id)
  }, [api, modelStore])

  // Step 1 of the two-step "add with discipline" flow.
  // Picks files via native dialog, copies them into the project, inserts DB rows,
  // but does NOT load into the viewer yet (caller shows discipline modal first).
  const pickModelsFromDialog = useCallback(async () => {
    return api.modelAddDialog()
  }, [api])

  // Step 2: given records from pickModelsFromDialog and a discipline assignment map,
  // update SQLite + load each model into the viewer with the correct color.
  const loadPickedModels = useCallback(
    async (
      records: Awaited<ReturnType<typeof api.modelAddDialog>>,
      assignments: Record<string, string>  // modelId → disciplineId
    ) => {
      for (const record of records) {
        const discipline = assignments[record.id] ?? 'other'
        const color = DISCIPLINE_COLOR[discipline] ?? '#4fc3f7'
        await api.modelUpdateProps(record.id, { discipline, color })
        const buffer = await api.readFile(record.filePath)
        if (!buffer) continue
        await loadIfc(record.name, buffer, { id: record.id, color, visible: true, discipline })
      }
    },
    [api, loadIfc]
  )

  // Change discipline label for a model.
  const setDiscipline = useCallback(async (id: string, discipline: string) => {
    await api.modelUpdateProps(id, { discipline })
  }, [api])

  return {
    models:              modelStore.models,
    restoreModels,
    addModelsFromDialog,
    addModelFromPath,
    pickModelsFromDialog,
    loadPickedModels,
    removeModel,
    toggleVisibility,
    setDiscipline,
  }
}
