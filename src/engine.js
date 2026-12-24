import CONFIG from './config.js'

// Curated tiers 1-4 score 10/30/60/85. Tier 5 (100) is awarded live when nobody else has given that deep answer today.
export const POINTS = [0, 10, 30, 60, 85, 100]

export function normalize(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/^(the|a|an) /, '')
    .trim()
}

function lev(a, b) {
  if (a === b) return 0
  const m = a.length, n = b.length
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[n]
}

const indexCache = new Map()
function indexFor(prompt) {
  if (indexCache.has(prompt.id)) return indexCache.get(prompt.id)
  const map = new Map()
  for (const tier of [1, 2, 3, 4]) {
    for (const entry of prompt.tiers[tier] || []) {
      const names = entry.split('|')
      for (const name of names) map.set(normalize(name), { tier, canonical: names[0] })
    }
  }
  indexCache.set(prompt.id, map)
  return map
}

/** Returns { tier, points, canonical } — tier 0 means not accepted. */
export function judge(prompt, input) {
  const q = normalize(input)
  if (!q) return { tier: 0, points: 0, canonical: null, reason: 'blank' }
  const map = indexFor(prompt)
  let hit = map.get(q)
  if (!hit && q.length >= 5) {
    // forgive small typos, scaled to length; never on short words
    const allow = q.length >= 9 ? 2 : 1
    let best = null, bestD = 99
    for (const [k, v] of map) {
      if (Math.abs(k.length - q.length) > allow) continue
      const d = lev(q, k)
      if (d < bestD) { bestD = d; best = v }
    }
    if (bestD <= allow) hit = best
  }
  if (!hit) return { tier: 0, points: 0, canonical: null, reason: 'unknown' }
  return { tier: hit.tier, points: POINTS[hit.tier], canonical: hit.canonical }
}

// ---------- seeded randomness ----------
export function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function pickPrompts(seed, count) {
  const r = rng(seed)
  const arr = CONFIG.prompts.slice()
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]] }
  return arr.slice(0, count)
}

// ---------- daily puzzle (Eastern time, resets at midnight ET) ----------
export function todayKey(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}
export function puzzleNumber(key = todayKey()) {
  const ms = Date.parse(key + 'T00:00:00Z') - Date.parse(CONFIG.launchDate + 'T00:00:00Z')
  return Math.max(1, Math.round(ms / 86400000) + 1)
}
export function dailyPrompts(key = todayKey()) {
  return pickPrompts(hashStr(CONFIG.slug + ':' + key), CONFIG.dailyCount)
}

// ---------- share text ----------
export function shareText({ results, total, label, url }) {
  const squares = results.map(r => CONFIG.tierEmoji[r.tier]).join('')
  return `${CONFIG.name} ${label} · ${total} pts · ${Math.round(total * CONFIG.world.perPoint).toLocaleString()} ${CONFIG.world.unit} ${CONFIG.icon}\n${squares}\n${rankFor(total).title}\n${url}`
}
export function unlimitedPrompts() { return pickPrompts((Math.random() * 2 ** 31) | 0, CONFIG.dailyCount) }
export function uid() {
  try { let u = localStorage.getItem(CONFIG.slug + ':uid'); if (!u) { u = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem(CONFIG.slug + ':uid', u) } return u }
  catch { return 'anon' + Math.random().toString(36).slice(2, 10) }
}
export function rankFor(total) {
  let rank = CONFIG.ranks[0]
  for (const r of CONFIG.ranks) if (total >= r.min) rank = r
  return rank
}

// ---------- local storage (best effort) ----------
const KEY = () => CONFIG.slug + ':stats:v1'
export function loadStats() {
  try { return JSON.parse(localStorage.getItem(KEY())) || {} } catch { return {} }
}
export function saveDaily(key, entry) {
  try {
    const s = loadStats()
    s.days = s.days || {}
    s.days[key] = entry
    localStorage.setItem(KEY(), JSON.stringify(s))
  } catch { /* storage unavailable */ }
}
export function streak(stats) {
  const days = stats.days || {}
  const d = new Date()
  if (!days[todayKey(d)]) d.setTime(d.getTime() - 86400000) // today not played yet: streak still alive from yesterday
  let n = 0
  while (days[todayKey(d)]) { n++; d.setTime(d.getTime() - 86400000) }
  return n
}
