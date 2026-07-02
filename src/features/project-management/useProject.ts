import { useState, useEffect, useCallback } from 'react'

export interface ProjectSummary {
  id: string
  name: string
  description: string
  dbPath: string
  createdAt: number
  updatedAt: number
  lastOpenedAt: number
}

interface ProjectState {
  current: ProjectSummary | null
  recent: ProjectSummary[]
  loading: boolean
  error: string | null
}

export function useProject() {
  const [state, setState] = useState<ProjectState>({
    current: null,
    recent: [],
    loading: false,
    error: null,
  })

  const api = window.electronAPI!

  const loadRecent = useCallback(async () => {
    const recent = await api.projectListRecent()
    setState((s) => ({ ...s, recent }))
  }, [api])

  useEffect(() => { loadRecent() }, [loadRecent])

  const createProject = useCallback(async (name: string, description?: string) => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const project = await api.projectCreate(name, description)
      setState((s) => ({ ...s, current: project, loading: false }))
      await loadRecent()
      return project
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to create project'
      setState((s) => ({ ...s, loading: false, error }))
      return null
    }
  }, [api, loadRecent])

  const openProject = useCallback(async (cdpPath?: string) => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const project = cdpPath
        ? await api.projectOpen(cdpPath)
        : await api.projectOpenDialog()
      if (!project) { setState((s) => ({ ...s, loading: false })); return null }
      setState((s) => ({ ...s, current: project, loading: false }))
      await loadRecent()
      return project
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to open project'
      setState((s) => ({ ...s, loading: false, error }))
      return null
    }
  }, [api, loadRecent])

  const closeProject = useCallback(async () => {
    await api.projectClose()
    setState((s) => ({ ...s, current: null }))
  }, [api])

  const removeRecent = useCallback(async (id: string) => {
    await api.projectRemoveRecent(id)
    await loadRecent()
  }, [api, loadRecent])

  return {
    current:       state.current,
    recent:        state.recent,
    loading:       state.loading,
    error:         state.error,
    createProject,
    openProject,
    closeProject,
    removeRecent,
  }
}
