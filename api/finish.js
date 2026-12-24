// Submit a finished daily score. Returns rank, percentile, histogram, leaderboard and answer counts.
import { hasRedis, pipeline, send, readBody, clean, k, DAY_TTL } from './_redis.js'

export default async function handler(req, res) {
  if (!hasRedis()) return send(res, 200, { offline: true })
  const b = req.method === 'POST' ? await readBody(req) : Object.fromEntries(new URL(req.url, 'http://x').searchParams)
  const game = b.game, day = clean(b.day, 10)
  if (!day) return send(res, 400, { error: 'missing day' })
  const lb = k(game, 'lb', day), names = k(game, 'names'), hist = k(game, 'hist', day)
  const prompts = String(b.prompts || '').split(',').map(p => clean(p, 30)).filter(Boolean).slice(0, 10)
  try {
    const cmds = []
    if (req.method === 'POST') {
      const uid = clean(b.uid, 32), score = Math.max(0, Math.min(1000, Number(b.score) | 0))
      if (!uid) return send(res, 400, { error: 'missing uid' })
      cmds.push(['ZADD', lb, 'NX', score, uid], ['EXPIRE', lb, DAY_TTL])
      cmds.push(['HINCRBY', hist, String(Math.min(9, Math.floor(score / 75))), 1], ['EXPIRE', hist, DAY_TTL])
      if (b.name) cmds.push(['HSET', names, uid, clean(b.name, 18)])
      cmds.push(['ZREVRANK', lb, uid], ['ZCOUNT', lb, '-inf', `(${score}`])
    }
    const base = cmds.length
    cmds.push(['ZCARD', lb], ['HGETALL', hist], ['ZREVRANGE', lb, 0, 9, 'WITHSCORES'])
    for (const p of prompts) cmds.push(['HGETALL', k(game, 'ans', day, p)])
    const r = await pipeline(cmds)
    const out = { total: r[base] }
    if (req.method === 'POST') { out.rank = (r[base - 2] ?? 0) + 1; out.below = r[base - 1] ?? 0 }
    const h = r[base + 1] || []; out.hist = Array(10).fill(0); for (let i = 0; i < h.length; i += 2) out.hist[+h[i]] = +h[i + 1]
    const top = r[base + 2] || []
    const ids = []; for (let i = 0; i < top.length; i += 2) ids.push(top[i])
    const nm = ids.length ? await pipeline([['HMGET', names, ...ids]]) : [[]]
    out.top = ids.map((id, i) => ({ name: nm[0][i] || `Player ${id.slice(-4).toUpperCase()}`, score: +top[i * 2 + 1], me: id === b.uid }))
    out.counts = {}
    prompts.forEach((p, i) => { const a = r[base + 3 + i] || []; const m = {}; for (let j = 0; j < a.length; j += 2) m[a[j]] = +a[j + 1]; out.counts[p] = m })
    send(res, 200, out)
  } catch (e) { send(res, 200, { offline: true }) }
}
