// Record one accepted answer and return how many players gave it before you.
import { hasRedis, pipeline, send, readBody, clean, k, DAY_TTL } from './_redis.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' })
  if (!hasRedis()) return send(res, 200, { offline: true })
  const b = await readBody(req)
  const day = clean(b.day, 10), prompt = clean(b.prompt, 30), answer = clean(b.answer, 60).toLowerCase()
  if (!day || !prompt || !answer) return send(res, 400, { error: 'missing fields' })
  const key = k(b.game, 'ans', day, prompt)
  try {
    const [after, total] = await pipeline([
      ['HINCRBY', key, answer, 1],
      ['HINCRBY', key, '__total', 1],
      ['EXPIRE', key, DAY_TTL],
    ])
    send(res, 200, { before: after - 1, total })
  } catch (e) { send(res, 200, { offline: true }) }
}
