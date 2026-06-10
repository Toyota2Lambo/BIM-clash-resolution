import { useModelStore } from '@/store/modelStore'

export function ModelTree() {
  const { models, toggleModelVisibility, removeModel } = useModelStore()

  if (models.length === 0) {
    return (
      <div className="p-4 text-gray-500 text-xs text-center">
        No models loaded
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1 p-2">
      {models.map((model: import('@/store/modelStore').ModelEntry) => (
        <div key={model.id} className="rounded bg-[#1e1e3a] border border-[#2a2a4a] overflow-hidden">
          {/* Model header */}
          <div className="flex items-center gap-2 px-2 py-2">
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: model.color }}
            />
            <span
              className="text-xs text-white flex-1 truncate font-medium"
              title={model.name}
            >
              {model.name}
            </span>
            <button
              onClick={() => toggleModelVisibility(model.id)}
              className="text-gray-400 hover:text-white text-xs p-1 rounded hover:bg-[#2a2a4a]"
              title={model.visible ? 'Hide' : 'Show'}
            >
              {model.visible ? '👁' : '🚫'}
            </button>
            <button
              onClick={() => removeModel(model.id)}
              className="text-gray-400 hover:text-red-400 text-xs p-1 rounded hover:bg-[#2a2a4a]"
              title="Remove model"
            >
              ✕
            </button>
          </div>

          {/* Element count */}
          <div className="px-3 pb-2 text-[10px] text-gray-500">
            {model.elements.length} elements
          </div>
        </div>
      ))}
    </div>
  )
}
