import CONFIG from './config.js'

// Progress visual. "climb": a tower filling floor by floor. "dig": a drill sinking through layers.
export default function Meter({ score, compact = false }) {
  const { mode, goal, layers, unit, perPoint } = CONFIG.meter
  const W = 140, H = compact ? 220 : 300, pad = 14
  const frac = Math.min(1, score / goal)
  const n = layers.length
  const bandH = (H - pad * 2) / n
  const reached = Math.min(n - 1, Math.floor(frac * n - 1e-9))
  const depth = Math.round(score * perPoint)

  if (mode === 'climb') {
    const top = pad + (H - pad * 2) * (1 - frac)
    return (
      <svg className="meter" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${depth} ${unit} up`}>
        {layers.map((l, i) => {
          const y = H - pad - bandH * (i + 1)
          return <g key={i}>
            <rect x={30} y={y} width={80} height={bandH - 2} rx={3} fill={i <= reached && score > 0 ? l.color : 'var(--empty)'} />
            {!compact && <text x={70} y={y + bandH / 2 + 4} textAnchor="middle" className="meter-label">{l.label}</text>}
          </g>
        })}
        <polygon points={`30,${pad} 70,${pad - 10} 110,${pad}`} fill="var(--accent2)" />
        <circle cx={120} cy={top} r={7} fill="var(--accent)" stroke="white" strokeWidth="2" />
        <text x={W / 2} y={H - 1} textAnchor="middle" className="meter-num">{depth} {unit}</text>
      </svg>
    )
  }
  // dig
  const y = pad + (H - pad * 2) * frac
  return (
    <svg className="meter" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${depth} ${unit} down`}>
      {layers.map((l, i) => (
        <g key={i}>
          <rect x={20} y={pad + bandH * i} width={100} height={bandH} fill={l.color} opacity={i <= reached || i === 0 ? 1 : 0.35} />
          {!compact && <text x={70} y={pad + bandH * i + bandH / 2 + 4} textAnchor="middle" className="meter-label dark">{l.label}</text>}
        </g>
      ))}
      <line x1={128} y1={pad - 6} x2={128} y2={y} stroke="var(--ink)" strokeWidth="3" />
      <polygon points={`120,${y - 4} 136,${y - 4} 128,${y + 10}`} fill="var(--ink)" />
      <text x={W / 2} y={H - 1} textAnchor="middle" className="meter-num">{depth} {unit}</text>
    </svg>
  )
}
