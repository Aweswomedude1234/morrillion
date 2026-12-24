// Minimal Upstash Redis REST client (env vars are injected by Vercel's Upstash/KV integration).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

export const hasRedis = () => Boolean(URL_ && TOKEN)

export async function pipeline(cmds) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  })
  if (!r.ok) throw new Error('redis ' + r.status)
  const out = await r.json()
  return out.map(x => x.result)
}
export const cmd = async (...c) => (await pipeline([c]))[0]

export function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { return JSON.parse(raw || '{}') } catch { return {} }
}

const clean = (s, n = 40) => String(s ?? '').replace(/[^\p{L}\p{N} '\-_.]/gu, '').trim().slice(0, n)
export { clean }

// All keys are namespaced per game so one database can serve every edition.
export const k = (game, ...parts) => [clean(game, 24) || 'game', ...parts].join(':')
const DAY_TTL = 60 * 60 * 24 * 9
export { DAY_TTL }
