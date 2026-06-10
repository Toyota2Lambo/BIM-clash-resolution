import { useEffect, useState } from 'react'
import { Viewer3D } from '@/components/Viewer3D/Viewer3D'
import { Toolbar } from '@/components/Toolbar/Toolbar'
import { ModelTree } from '@/components/ModelTree/ModelTree'
import { ClashList } from '@/components/ClashPanel/ClashList'
import { StatusBar } from '@/components/StatusBar/StatusBar'

export default function App() {
  const [revitAvailable, setRevitAvailable] = useState(false)

  useEffect(() => {
    window.electronAPI?.detectRevit().then((result) => {
      setRevitAvailable(result !== null)
    })
  }, [])

  return (
    <div className="flex flex-col h-screen bg-[#12122a] text-white overflow-hidden">
      <Toolbar revitAvailable={revitAvailable} />

      <div className="flex flex-1 overflow-hidden">
        <div className="w-56 flex-shrink-0 bg-[#0f0f23] border-r border-[#2a2a4a] overflow-y-auto">
          <div className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase tracking-widest border-b border-[#2a2a4a]">
            Models
          </div>
          <ModelTree />
        </div>

        <div className="flex-1 relative overflow-hidden">
          <Viewer3D />
        </div>
      </div>

      <div className="h-48 bg-[#0f0f23] border-t border-[#2a2a4a] flex flex-col">
        <div className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase tracking-widest border-b border-[#2a2a4a]">
          Clash Results
        </div>
        <div className="flex-1 overflow-hidden">
          <ClashList />
        </div>
      </div>

      <StatusBar />
    </div>
  )
}
