import { useModelStore } from '@/store/modelStore'
import { useClashStore } from '@/store/clashStore'

function Separator() {
  return (
    <span
      style={{
        display: 'inline-block',
        width: 1,
        height: 12,
        background: '#3e3e3e',
        margin: '0 8px',
        verticalAlign: 'middle',
        flexShrink: 0,
      }}
    />
  )
}

function Stat({ label, value, valueColor }: { label: string; value: string | number; valueColor?: string }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <span style={{ color: '#555555' }}>{label}:</span>
      <span style={{ color: valueColor ?? '#999999' }}>{value}</span>
    </span>
  )
}

export function StatusBar() {
  const { models } = useModelStore()
  const { clashes, isRunning } = useClashStore()

  const totalElements = models.reduce(
    (acc: number, m: import('@/store/modelStore').ModelEntry) => acc + m.elements.length,
    0
  )

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: 22,
        padding: '0 10px',
        background: '#1e1e1e',
        borderTop: '1px solid #3e3e3e',
        fontSize: 10,
        color: '#858585',
        userSelect: 'none',
        flexShrink: 0,
        gap: 0,
      }}
    >
      <Stat label="Models" value={models.length} />
      <Separator />
      <Stat label="Elements" value={totalElements.toLocaleString()} />
      <Separator />
      <Stat
        label="Clashes"
        value={clashes.length}
        valueColor={clashes.length > 0 ? '#e51400' : '#999999'}
      />

      {isRunning && (
        <>
          <Separator />
          <span
            style={{
              color: '#0078d4',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                display: 'inline-block',
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#0078d4',
                animation: 'pulse 1s ease-in-out infinite',
              }}
            />
            Running clash detection…
          </span>
        </>
      )}

      {/* Right side */}
      <div style={{ marginLeft: 'auto', color: '#444444', letterSpacing: 0.3 }}>
        Navisworks 2025 &nbsp;·&nbsp; ClashDetect v0.1.0
      </div>

      <style>{`@keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }`}</style>
    </div>
  )
}
