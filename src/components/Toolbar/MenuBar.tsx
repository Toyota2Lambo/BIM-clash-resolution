export function MenuBar() {
  const menus = ['File', 'Edit', 'View', 'Viewpoint', 'Review', 'Animation', 'Output', 'Help']

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        height: 24,
        background: '#333333',
        borderBottom: '1px solid #3e3e3e',
        fontSize: 11,
        color: '#cccccc',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      {/* App logo / name */}
      <div
        style={{
          padding: '0 10px',
          fontWeight: 600,
          color: '#fff',
          borderRight: '1px solid #3e3e3e',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 11,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            background: '#0078d4',
            borderRadius: 2,
            display: 'inline-block',
            flexShrink: 0,
          }}
        />
        ClashDetect
      </div>

      {menus.map((m) => (
        <button
          key={m}
          style={{
            padding: '0 10px',
            height: '100%',
            background: 'transparent',
            color: '#cccccc',
            border: 'none',
            cursor: 'pointer',
            fontSize: 11,
          }}
          onMouseOver={(e) => (e.currentTarget.style.background = '#555555')}
          onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          {m}
        </button>
      ))}
    </div>
  )
}
