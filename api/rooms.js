// Public room directory + quick-play matchmaking.
// GET  /api/rooms?game=x               -> list of live public rooms
// POST /api/rooms {game, code, host, size, count, status, public}  -> heartbeat a room (expires after 25s)
// POST /api/rooms {game, quick: size}  -> a joinable lobby code for that size bucket, or {host:true}
// DELETE /api/rooms?game=x&code=ABCD   -> remove a room
import { hasRedis, pipeline, cmd, send, readBody, clean, k } from './_redis.js'

const TTL_MS = 25000

async function list(game) {
  const raw = await cmd('HGETALL', k(game, 'rooms'))
  const now = Date.now(), rooms = [], dead = []
  for (let i = 0; i < (raw || []).length; i += 2) {
    try { const r = JSON.parse(raw[i + 1]); if (now - r.t > TTL_MS) dead.push(raw[i]); else rooms.push(r) } catch { dead.push(raw[i]) }
  }
  if (dead.length) pipeline([['HDEL', k(game, 'rooms'), ...dead]]).catch(() => {})
  return rooms.sort((a, b) => (a.status === 'lobby' ? 0 : 1) - (b.status === 'lobby' ? 0 : 1) || b.count - a.count)
}

export default async function handler(req, res) {
  if (!hasRedis()) return send(res, 200, { offline: true, rooms: [] })
  const q = Object.fromEntries(new URL(req.url, 'http://x').searchParams)
  try {
    if (req.method === 'GET') {
      const rooms = await list(q.game)
      return send(res, 200, { rooms: rooms.filter(r => r.public).slice(0, 60), online: rooms.reduce((s, r) => s + r.count, 0) })
    }
    if (req.method === 'DELETE') {
      await cmd('HDEL', k(q.game, 'rooms'), clean(q.code, 4).toUpperCase())
      return send(res, 200, { ok: true })
    }
    const b = await readBody(req)
    if (b.quick) {
      const size = Math.max(2, Math.min(10, b.quick | 0))
      const open = (await list(b.game)).filter(r => r.quick && r.public && r.status === 'lobby' && r.size === size && r.count < r.size)
      if (open.length) return send(res, 200, { code: open[0].code })
      return send(res, 200, { host: true })
    }
    const code = clean(b.code, 4).toUpperCase()
    if (code.length !== 4) return send(res, 400, { error: 'bad code' })
    const room = { code, host: clean(b.host, 18) || 'Host', size: Math.max(2, Math.min(16, b.size | 0)), count: Math.max(1, b.count | 0),
      status: b.status === 'playing' ? 'playing' : 'lobby', public: !!b.public, quick: !!b.quickRoom, t: Date.now() }
    await cmd('HSET', k(b.game, 'rooms'), code, JSON.stringify(room))
    send(res, 200, { ok: true })
  } catch (e) { send(res, 200, { offline: true, rooms: [] }) }
}
