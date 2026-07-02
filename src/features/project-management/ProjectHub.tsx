import { useState } from 'react'
import { useProject, type ProjectSummary } from './useProject'

interface NewProjectFormProps {
  onSubmit: (name: string, description: string) => void
  onCancel: () => void
  loading: boolean
}

function NewProjectForm({ onSubmit, onCancel, loading }: NewProjectFormProps) {
  const [name, setName]         = useState('')
  const [description, setDesc]  = useState('')

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[#1e1e2e] border border-white/10 rounded-xl p-6 w-full max-w-md shadow-2xl">
        <h2 className="text-white text-lg font-semibold mb-4">New Project</h2>

        <label className="block text-xs text-white/50 uppercase tracking-wider mb-1">
          Project Name
        </label>
        <input
          autoFocus
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-blue-500 mb-4"
          placeholder="Hospital Tower — Coordination"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && name.trim() && onSubmit(name.trim(), description)}
        />

        <label className="block text-xs text-white/50 uppercase tracking-wider mb-1">
          Description (optional)
        </label>
        <textarea
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-blue-500 resize-none mb-6"
          placeholder="Structural vs MEP clash review"
          rows={2}
          value={description}
          onChange={(e) => setDesc(e.target.value)}
        />

        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm text-white/60 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            disabled={!name.trim() || loading}
            onClick={() => onSubmit(name.trim(), description)}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {loading ? 'Creating…' : 'Create Project'}
          </button>
        </div>
      </div>
    </div>
  )
}

function formatDate(ts: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).format(new Date(ts))
}

interface RecentCardProps {
  project: ProjectSummary
  onOpen: () => void
  onRemove: () => void
}

function RecentCard({ project, onOpen, onRemove }: RecentCardProps) {
  return (
    <div
      onClick={onOpen}
      className="group relative bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-lg p-4 cursor-pointer transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-white text-sm font-medium truncate">{project.name}</p>
          {project.description && (
            <p className="text-white/40 text-xs mt-0.5 truncate">{project.description}</p>
          )}
          <p className="text-white/30 text-xs mt-2">
            Opened {formatDate(project.lastOpenedAt)}
          </p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-white/70 transition-all text-lg leading-none mt-0.5"
          title="Remove from recent"
        >
          ×
        </button>
      </div>
    </div>
  )
}

interface ProjectHubProps {
  onProjectOpened: (project: ProjectSummary) => void
}

export function ProjectHub({ onProjectOpened }: ProjectHubProps) {
  const [showNewForm, setShowNewForm] = useState(false)
  const { recent, loading, error, createProject, openProject, removeRecent } = useProject()

  async function handleCreate(name: string, description: string) {
    const project = await createProject(name, description)
    if (project) { setShowNewForm(false); onProjectOpened(project) }
  }

  async function handleOpen(cdpPath?: string) {
    const project = await openProject(cdpPath)
    if (project) onProjectOpened(project)
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0f0f1a] px-6">
      {showNewForm && (
        <NewProjectForm
          loading={loading}
          onSubmit={handleCreate}
          onCancel={() => setShowNewForm(false)}
        />
      )}

      <div className="w-full max-w-lg">
        {/* Logo / title */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-white tracking-tight">ClashDetect</h1>
          <p className="text-white/40 text-sm mt-1">BIM Clash Detection & Coordination</p>
        </div>

        {/* Primary actions */}
        <div className="flex gap-3 mb-8">
          <button
            onClick={() => setShowNewForm(true)}
            className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            New Project
          </button>
          <button
            onClick={() => handleOpen()}
            className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Open Project…
          </button>
        </div>

        {/* Error */}
        {error && (
          <p className="text-red-400 text-xs text-center mb-4">{error}</p>
        )}

        {/* Recent projects */}
        {recent.length > 0 && (
          <>
            <p className="text-white/30 text-xs uppercase tracking-wider mb-3">Recent</p>
            <div className="flex flex-col gap-2">
              {recent.map((p) => (
                <RecentCard
                  key={p.id}
                  project={p}
                  onOpen={() => handleOpen(p.dbPath)}
                  onRemove={() => removeRecent(p.id)}
                />
              ))}
            </div>
          </>
        )}

        {recent.length === 0 && !loading && (
          <p className="text-white/20 text-sm text-center mt-4">
            No recent projects. Create one to get started.
          </p>
        )}
      </div>
    </div>
  )
}
