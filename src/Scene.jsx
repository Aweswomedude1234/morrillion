import { useEffect, useRef, useState } from 'react'
import CONFIG from './config.js'
import { WORLDS, WW } from './worlds.js'

const world = WORLDS[CONFIG.world.kind]
const MAX_PTS = 700
const range = world.dir === 'down' ? world.height - 30 - world.base : world.base - 160
const PX_PER_PT = range / MAX_PTS
let painted = null
function worldCanvas() {
  if (painted) return painted
  painted = document.createElement('canvas'); painted.width = WW; painted.height = world.height
  const c = painted.getContext('2d'); c.imageSmoothingEnabled = false; world.paint(c); return painted
}
const avatarY = pts => world.dir === 'down' ? world.base + pts * PX_PER_PT : world.base - pts * PX_PER_PT

/** Full-screen animated world. `score` is the target; the avatar glides there. `label` rides along with it. */
export default function Scene({ score = 0, label = '', home = false }) {
  const cv = useRef(null)
  const shown = useRef(score)
  const target = useRef(score)
  const [view, setView] = useState({ cam: 0, scale: 1, vh: 180, y: avatarY(score) })
  target.current = score

  useEffect(() => {
    let raf, alive = true
    const ctx = cv.current.getContext('2d')
    const frame = t => {
      if (!alive) return
      const W = window.innerWidth, H = window.innerHeight
      const scale = W / WW, vh = Math.ceil(H / scale)
      if (cv.current.height !== vh) { cv.current.width = WW; cv.current.height = vh }
      shown.current += (target.current - shown.current) * 0.06
      if (Math.abs(target.current - shown.current) < 0.3) shown.current = target.current
      const y = avatarY(shown.current)
      const cam = home ? (world.dir === 'down' ? 0 : world.height - vh) : Math.max(0, Math.min(world.height - vh, y - vh * 0.42))
      ctx.imageSmoothingEnabled = false
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, WW, vh)
      ctx.drawImage(worldCanvas(), 0, Math.round(cam), WW, vh, 0, 0, WW, vh)
      ctx.save(); ctx.translate(0, -Math.round(cam)); world.avatar(ctx, world.ax, Math.round(y), t); ctx.restore()
      setView(v => (Math.abs(v.cam - cam) > 0.5 || v.scale !== scale || Math.abs(v.y - y) > 0.5) ? { cam, scale, vh, y } : v)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { alive = false; cancelAnimationFrame(raf) }
  }, [home])

  const toScreen = wy => (wy - view.cam) * view.scale
  const depth = Math.round(shown.current * CONFIG.world.perPoint)
  return (
    <div className="scene" aria-hidden="true">
      <canvas ref={cv} />
      {!home && CONFIG.world.markers.map((m, i) => {
        const sy = toScreen(avatarY(m.pts))
        if (sy < -40 || sy > window.innerHeight + 40) return null
        return <div key={i} className={`marker ${i % 2 ? 'right' : 'left'}`} style={{ top: sy }}>{i % 2 ? `${m.text} ──` : `── ${m.text}`}</div>
      })}
      {label && <div className="ride" style={{ top: toScreen(view.y) - 34 * (world.dir === 'down' ? 1 : -1) - 12, left: world.ax * view.scale }}>“{label}” {world.dir === 'down' ? '▼' : '▲'}</div>}
      {!home && <div className="gauge">{[0, 100, 200, 300, 400, 500, 600].map(p => { const sy = toScreen(avatarY(p)); return sy > 60 && sy < window.innerHeight - 20 ? <span key={p} style={{ top: sy }}>{Math.round(p * CONFIG.world.perPoint)}{CONFIG.world.short}</span> : null })}</div>}
      <span className="sr" data-depth={depth} />
    </div>
  )
}

export { PX_PER_PT }
