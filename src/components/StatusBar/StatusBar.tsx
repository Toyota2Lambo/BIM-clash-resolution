import { useModelStore } from '@/store/modelStore'
import { useClashStore } from '@/store/clashStore'

export function StatusBar() {
  const { models } = useModelStore()
  const { clashes, isRunning } = useClashStore()

  const totalElements = models.reduce((acc: number, m: import('@/store/modelStore').ModelEntry) => acc + m.elements.length, 0)

  return (
    <div className="flex items-center gap-4 px-3 py-1 bg-[#0a0a1a] border-t border-[#2a2a4a] text-[10px] text-gray-500 select-none">
      <span>Models: <span className="text-gray-300">{models.length}</span></span>
      <span>Elements: <span className="text-gray-300">{totalElements.toLocaleString()}</span></span>
      <span>Clashes: <span className={clashes.length > 0 ? 'text-red-400' : 'text-gray-300'}>{clashes.length}</span></span>
      {isRunning && (
        <span className="text-blue-400 animate-pulse">⟳ Running clash detection…</span>
      )}
      <div className="ml-auto">ClashDetect v0.1.0</div>
    </div>
  )
}
