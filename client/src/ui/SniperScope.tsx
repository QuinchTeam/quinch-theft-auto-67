import "./sniper-scope.css"

export function SniperScope({ zoom, onZoom }: { zoom: number; onZoom: (level: number) => void }) {
  return (
    <div className="sniper-scope">
      <div className="sniper-lens">
        <svg viewBox="-300 -300 600 600" fill="none" role="img" aria-label={`Sniper scope ${zoom}×`}>
          <g stroke="#101e22">
            {[0, 90, 180, 270].map((angle) => (
              <g key={angle} transform={`rotate(${angle})`}>
                <path strokeWidth="5" d="M-300 0H-155" />
                <path strokeWidth="1.5" d="M-155 0H-6" />
                {[1, 2, 3, 4, 5, 6, 7].map((tick) => {
                  const half = tick % 2 ? 3 : 6
                  return <path key={tick} d={`M${-tick * 19} ${-half}v${half * 2}`} />
                })}
              </g>
            ))}
            <circle r="292" strokeWidth="1.5" strokeDasharray="1.5 4.87" />
            <path d="M-27 38H27M-21 76H21M-14 114H14" opacity=".75" />
          </g>
          <circle r="2.7" fill="#ff3c32" stroke="#54120b" strokeWidth=".8" />
        </svg>
        <div className="sniper-scale">
          {[2, 4, 8, 16].map((level) => (
            <span key={level} data-active={zoom === level}>
              <span>{level}×</span>
              <button
                aria-label={`Zoom to ${level}×`}
                aria-pressed={zoom === level}
                onPointerDown={(e) => {
                  // A second thumb can change zoom while the first moves.
                  e.preventDefault()
                  onZoom(level)
                }}
                onClick={() => onZoom(level)}
              >{level}×</button>
            </span>
          ))}
        </div>
        <span className="sniper-help">
          <span>Scroll to zoom · Left-click to fire · Right-click to exit</span>
          <span>Tap or pinch to zoom · Tap Scope to exit</span>
        </span>
      </div>
    </div>
  )
}
