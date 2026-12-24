// Hot-potato party mode. The host's browser runs the game; guests connect over WebRTC via PeerJS.
// The host also heartbeats the room to /api/rooms so it shows up in the public list and quick play.
import Peer from 'peerjs'
import CONFIG from './config.js'
import { judge, normalize, rng } from './engine.js'
import { heartbeatRoom, removeRoom } from './api.js'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
export const makeCode = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')
const peerId = code => `${CONFIG.slug}-pp-${code.toUpperCase()}`
export const START_HEARTS = 2, MAX_HEARTS = 3, PEARLS_FOR_HEART = 3
const fuseFor = passes => Math.max(6000, 14000 - passes * 500)

export class Party {
  constructor({ name, onState, onError, onReject }) {
    Object.assign(this, { name: name.slice(0, 18) || 'Player', onState, onError, onReject })
    this.conns = new Map(); this.state = null; this.isHost = false; this.myId = null
  }

  // ---------------- host ----------------
  host({ size = 6, isPublic = true, quick = false } = {}) {
    this.isHost = true
    const code = makeCode()
    this.peer = new Peer(peerId(code))
    this.peer.on('open', () => {
      this.myId = 'host'
      this.state = { code, phase: 'lobby', size, public: isPublic, quick, players: { host: { name: this.name, hearts: START_HEARTS, pearls: 0, out: false, host: true } },
        order: [], holder: null, prompt: null, used: [], deadline: 0, passes: 0, log: [], winner: null, autoStartAt: 0 }
      this.emit(); this.beat()
      this.beatTimer = setInterval(() => this.beat(), 8000)
      this.tick = setInterval(() => this.loop(), 250)
    })
    this.peer.on('connection', conn => this.accept(conn))
    this.peer.on('error', err => { if (err.type === 'unavailable-id') { this.peer.destroy(); this.host({ size, isPublic, quick }) } else this.onError?.(friendly(err)) })
  }
  beat() {
    const s = this.state; if (!s) return
    heartbeatRoom({ code: s.code, host: this.name, size: s.size, count: Object.keys(s.players).length, status: s.phase === 'lobby' ? 'lobby' : 'playing', public: s.public, quickRoom: s.quick })
  }
  accept(conn) {
    conn.on('data', msg => this.handle(conn, msg))
    conn.on('close', () => this.drop(conn.peer))
  }
  drop(id) {
    this.conns.delete(id)
    const s = this.state; if (!s?.players[id]) return
    const wasHolder = s.holder === id
    delete s.players[id]; s.order = s.order.filter(x => x !== id)
    if (s.phase === 'playing') { if (this.alive().length <= 1) this.finish(); else if (wasHolder) this.passFrom(id, true) }
    this.emit(); this.beat()
  }
  handle(conn, msg) {
    const s = this.state; if (!s) return
    if (msg.t === 'join') {
      if (Object.keys(s.players).length >= s.size) return conn.send({ t: 'denied', why: 'That room is full.' })
      if (s.phase !== 'lobby') return conn.send({ t: 'denied', why: 'That game already started.' })
      this.conns.set(conn.peer, conn)
      s.players[conn.peer] = { name: String(msg.name || 'Player').slice(0, 18), hearts: START_HEARTS, pearls: 0, out: false }
      conn.send({ t: 'you', id: conn.peer })
      this.log(`${s.players[conn.peer].name} joined`)
      this.emit(); this.beat()
    } else if (msg.t === 'answer') this.answer(conn.peer, msg.text)
  }
  alive() { return this.state.order.filter(id => this.state.players[id] && !this.state.players[id].out) }
  log(text, extra = {}) { const s = this.state; s.log = [...s.log.slice(-14), { text, ...extra }] }
  newPrompt() {
    const s = this.state, r = rng((Math.random() * 2 ** 31) | 0)
    const pool = CONFIG.prompts.filter(p => p.id !== s.prompt?.id && !p.dailyOnly)
    const p = pool[Math.floor(r() * pool.length)]
    s.prompt = { id: p.id, q: p.q, hint: p.hint || '' }; s.used = []; s.passes = 0
  }
  start() {
    const s = this.state
    if (Object.keys(s.players).length < 2) return
    s.order = Object.keys(s.players).sort(() => Math.random() - 0.5)
    for (const p of Object.values(s.players)) Object.assign(p, { hearts: START_HEARTS, pearls: 0, out: false })
    s.phase = 'playing'; s.winner = null; s.log = []; s.autoStartAt = 0
    this.newPrompt(); s.holder = s.order[0]; s.deadline = Date.now() + fuseFor(0) + 1500
    this.log(`🎈 ${s.players[s.holder].name} has it first`)
    this.emit(); this.beat()
  }
  answer(id, text) {
    const s = this.state
    if (s.phase !== 'playing' || s.holder !== id) return
    const prompt = CONFIG.prompts.find(p => p.id === s.prompt.id)
    const v = judge(prompt, String(text || '').slice(0, 60))
    const who = s.players[id]
    if (v.tier === 0) return this.reject(id, text, 'no echo')
    const key = normalize(v.canonical)
    if (s.used.includes(key)) return this.reject(id, text, 'already said')
    s.used.push(key)
    let bonus = ''
    if (v.tier >= 3) { who.pearls += 1; if (who.pearls >= PEARLS_FOR_HEART) { who.pearls = 0; if (who.hearts < MAX_HEARTS) { who.hearts += 1; bonus = ' · +1 ❤' } } }
    this.log(`${who.name}: ${v.canonical}`, { tier: v.tier, bonus })
    s.passes += 1
    this.passFrom(id)
    this.emit()
  }
  reject(id, text, why) {
    if (id === 'host') this.onReject?.(text, why)
    else this.conns.get(id)?.send({ t: 'reject', text, why })
  }
  passFrom(id, dropped = false) {
    const s = this.state, alive = this.alive()
    if (alive.length <= 1) return this.finish()
    const order = s.order.filter(x => s.players[x])
    let i = order.indexOf(id); if (i < 0) i = 0
    for (let k = 1; k <= order.length; k++) { const n = order[(i + k) % order.length]; if (!s.players[n].out && (n !== id || dropped)) { s.holder = n; break } }
    s.deadline = Date.now() + fuseFor(s.passes)
  }
  loop() {
    const s = this.state; if (!s) return
    if (s.phase === 'lobby' && s.quick) {
      const n = Object.keys(s.players).length
      if (n >= s.size) return this.start()
      if (n >= 2 && !s.autoStartAt) { s.autoStartAt = Date.now() + 20000; this.emit() }
      if (n < 2 && s.autoStartAt) { s.autoStartAt = 0; this.emit() }
      if (s.autoStartAt && Date.now() >= s.autoStartAt) this.start()
      return
    }
    if (s.phase !== 'playing' || Date.now() < s.deadline) return
    const who = s.players[s.holder]
    if (!who) return this.passFrom(s.holder, true)
    who.hearts -= 1
    if (who.hearts <= 0) { who.out = true; this.log(`💥 ${who.name} popped and is out`, { pop: true }) }
    else this.log(`💥 ${who.name} popped (${who.hearts} ❤ left)`, { pop: true })
    if (this.alive().length <= 1) return this.finish()
    this.newPrompt()
    const from = s.holder
    if (who.out) this.passFrom(from, true); else s.deadline = Date.now() + fuseFor(0) + 1500
    s.pop = Date.now()
    this.emit()
  }
  finish() {
    const s = this.state, alive = this.alive()
    s.phase = 'over'; s.winner = alive[0] ? s.players[alive[0]].name : null; s.holder = null
    this.log(s.winner ? `🏆 ${s.winner} wins` : 'Game over')
    this.emit(); this.beat()
  }
  backToLobby() { const s = this.state; s.phase = 'lobby'; s.winner = null; s.log = []; this.emit(); this.beat() }
  kick(id) { this.conns.get(id)?.send({ t: 'denied', why: 'The host removed you.' }); setTimeout(() => this.conns.get(id)?.close(), 200) }

  // ---------------- guest ----------------
  join(code) {
    this.peer = new Peer()
    this.peer.on('open', () => {
      const conn = this.peer.connect(peerId(code), { reliable: true })
      this.hostConn = conn
      const timer = setTimeout(() => this.onError?.(`Couldn't reach room ${code.toUpperCase()}.`), 10000)
      conn.on('open', () => { clearTimeout(timer); conn.send({ t: 'join', name: this.name }) })
      conn.on('data', msg => {
        if (msg.t === 'you') this.myId = msg.id
        else if (msg.t === 'state') { const now = Date.now(); this.state = { ...msg.s, localDeadline: msg.s.remain ? now + msg.s.remain : 0, localAuto: msg.s.autoRemain ? now + msg.s.autoRemain : 0 }; this.onState?.(this.view()) }
        else if (msg.t === 'reject') this.onReject?.(msg.text, msg.why)
        else if (msg.t === 'denied') { clearTimeout(timer); this.onError?.(msg.why) }
      })
      conn.on('close', () => this.onError?.('The host left, so the room closed.'))
    })
    this.peer.on('error', err => this.onError?.(friendly(err, code)))
  }

  // ---------------- both ----------------
  send(text) { if (this.isHost) this.answer('host', text); else this.hostConn?.send({ t: 'answer', text }) }
  view() { return { ...this.state, myId: this.myId, isHost: this.isHost } }
  emit() {
    const s = this.state, now = Date.now()
    s.remain = s.deadline ? s.deadline - now : 0; s.autoRemain = s.autoStartAt ? s.autoStartAt - now : 0
    s.localDeadline = s.deadline; s.localAuto = s.autoStartAt
    for (const c of this.conns.values()) if (c.open) c.send({ t: 'state', s })
    this.onState?.(this.view())
  }
  leave() {
    clearInterval(this.beatTimer); clearInterval(this.tick)
    if (this.isHost && this.state) removeRoom(this.state.code)
    try { this.peer?.destroy() } catch { /* gone */ }
  }
}

function friendly(err, code) {
  if (err.type === 'peer-unavailable') return `Room ${String(code || '').toUpperCase()} isn't open anymore.`
  if (err.type === 'browser-incompatible') return 'This browser does not support live rooms.'
  if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) return 'Connection problem. Check your internet and try again.'
  return 'Something went wrong with the room. Try again.'
}
