// Thin client for the serverless API. Every call fails soft: the game still works offline.
import CONFIG from './config.js'
const G = CONFIG.slug

async function call(path, opts = {}) {
  try {
    const r = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json' } })
    if (!r.ok) return { offline: true }
    return await r.json()
  } catch { return { offline: true } }
}
const post = (path, body) => call(path, { method: 'POST', body: JSON.stringify({ game: G, ...body }) })

export const recordAnswer = (day, prompt, answer) => post('/api/answer', { day, prompt, answer })
export const finishDaily = (day, prompts, uid, score, name) => post('/api/finish', { day, prompts: prompts.join(','), uid, score, name })
export const listRooms = () => call(`/api/rooms?game=${G}`)
export const heartbeatRoom = room => post('/api/rooms', room)
export const quickMatch = size => post('/api/rooms', { quick: size })
export const removeRoom = code => call(`/api/rooms?game=${G}&code=${code}`, { method: 'DELETE' })
