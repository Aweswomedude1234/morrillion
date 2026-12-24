// Redis client for Vercel functions. Uses REDIS_URL (Redis Cloud via Vercel Marketplace) over TCP,
// or the Upstash REST variables if those are set instead. The connection is reused between invocations.
import { createClient } from 'redis'

const REDIS_URL = process.env.REDIS_URL
const REST_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const REST_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

export const hasRedis = () => Boolean(REDIS_URL || (REST_URL && REST_TOKEN))

let clientPromise = globalThis.__illionRedis
function client() {
  if (!clientPromise) {
    const c = createClient({ url: REDIS_URL, socket: { connectTimeout: 4000, reconnectStrategy: n => (n > 2 ? false : 200) } })
    c.on('error', () => { globalThis.__illionRedis = clientPromise = null })
    clientPromise = globalThis.__illionRedis = c.connect().then(() => c)
  }
  return clientPromise
}

export async function pipeline(cmds) {
  if (REDIS_URL) {
    const c = await client()
    const m = c.multi()
    for (const cmd of cmds) m.addCommand(cmd.map(String))
    return (await m.execAsPipeline()).map(flat)
  }
  const r = await fetch(`${REST_URL}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${REST_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) })
  if (!r.ok) throw new Error('redis ' + r.status)
  return (await r.json()).map(x => x.result)
}
// node-redis returns maps as objects and WITHSCORES as pairs; flatten to the classic RESP2 shape.
function flat(v) {
  if (v instanceof Error) throw v
  if (v instanceof Map) return [...v].flat().map(String)
  if (v && typeof v === 'object' && !Array.isArray(v)) return Object.entries(v).flat().map(String)
  if (Array.isArray(v) && v.length && v.every(x => Array.isArray(x) && x.length === 2)) return v.flat().map(String)
  return v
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

export const clean = (s, n = 40) => String(s ?? '').replace(/[^\p{L}\p{N} '\-_.]/gu, '').trim().slice(0, n)
// All keys are namespaced per game so one database serves every edition.
export const k = (game, ...parts) => [clean(game, 24) || 'game', ...parts].join(':')
export const DAY_TTL = 60 * 60 * 24 * 9
