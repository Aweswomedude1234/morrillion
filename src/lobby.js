// Peer-to-peer party lobbies. The host's browser is the authority; guests connect
// to it through the free PeerJS signaling broker, then talk directly over WebRTC.
import Peer from 'peerjs'
import CONFIG from './config.js'
import { pickPrompts, normalize, judge } from './engine.js'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
export const makeCode = () => Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')
const peerId = code => `${CONFIG.slug}-room-${code.toUpperCase()}`
export const PARTY_COUNT = 5
const MAX_PLAYERS = 12

function freshState(code) {
  return { code, phase: 'waiting', round: 0, seed: 0, players: {}, final: null }
}

/** Score a finished round: answers that two or more players share are halved. */
export function scoreRound(players) {
  const counts = Array.from({ length: PARTY_COUNT }, () => new Map())
  for (const p of Object.values(players)) {
    (p.answers || []).forEach((a, i) => {
      if (a && a.points > 0) { const k = normalize(a.canonical); counts[i].set(k, (counts[i].get(k) || 0) + 1) }
    })
  }
  const out = {}
  for (const [id, p] of Object.entries(players)) {
    let total = 0
    const detail = (p.answers || []).map((a, i) => {
      if (!a || a.points <= 0) return { ...a, final: 0, shared: false }
      const shared = counts[i].get(normalize(a.canonical)) > 1
      const final = shared ? Math.floor(a.points / 2) : a.points
      total += final
      return { ...a, final, shared }
    })
    out[id] = { total, detail }
  }
  return out
}

export class Lobby {
  constructor({ name, onState, onError }) {
    this.name = name.slice(0, 18) || 'Player'
    this.onState = onState
    this.onError = onError
    this.conns = new Map()
    this.state = null
    this.isHost = false
    this.myId = null
  }

  host() {
    this.isHost = true
    const code = makeCode()
    this.peer = new Peer(peerId(code))
    this.peer.on('open', () => {
      this.myId = 'host'
      this.state = freshState(code)
      this.state.players.host = { name: this.name, answers: [], done: false, host: true }
      this.emit()
    })
    this.peer.on('connection', conn => this.acceptGuest(conn))
    this.peer.on('error', err => {
      if (err.type === 'unavailable-id') { this.peer.destroy(); this.host() } // code collision: try another
      else this.onError?.(friendly(err))
    })
  }

  acceptGuest(conn) {
    conn.on('data', msg => this.handle(conn, msg))
    conn.on('close', () => {
      this.conns.delete(conn.peer)
      if (this.state?.players[conn.peer]) { delete this.state.players[conn.peer]; this.maybeFinish(); this.emit() }
    })
  }

  handle(conn, msg) {
    const s = this.state
    if (!s) return
    if (msg.t === 'join') {
      if (Object.keys(s.players).length >= MAX_PLAYERS) { conn.send({ t: 'denied', why: 'Lobby is full.' }); return }
      this.conns.set(conn.peer, conn)
      s.players[conn.peer] = { name: String(msg.name || 'Player').slice(0, 18), answers: [], done: s.phase === 'playing' }
      conn.send({ t: 'you', id: conn.peer })
    } else if (msg.t === 'answer' && s.phase === 'playing' && s.players[conn.peer]) {
      this.recordAnswer(conn.peer, msg.i, msg.a)
    } else if (msg.t === 'done' && s.players[conn.peer]) {
      s.players[conn.peer].done = true
      this.maybeFinish()
    }
    this.emit()
  }

  recordAnswer(id, i, a) {
    if (typeof i !== 'number' || i < 0 || i >= PARTY_COUNT) return
    const p = this.state.players[id]
    const text = String(a?.text || '').slice(0, 60)
    const v = judge(pickPrompts(this.state.seed, PARTY_COUNT)[i], text) // host re-checks every answer
    p.answers[i] = { text, canonical: v.canonical, tier: v.tier, points: v.points }
  }

  maybeFinish() {
    const s = this.state
    if (s.phase !== 'playing') return
    const ps = Object.values(s.players)
    if (ps.length && ps.every(p => p.done)) { s.phase = 'results'; s.final = scoreRound(s.players) }
  }

  // ---- host controls ----
  startRound() {
    const s = this.state
    s.round += 1
    s.seed = (Math.random() * 2 ** 31) | 0
    s.phase = 'playing'
    s.final = null
    for (const p of Object.values(s.players)) { p.answers = []; p.done = false }
    this.emit()
  }
  endRoundNow() {
    const s = this.state
    for (const p of Object.values(s.players)) p.done = true
    this.maybeFinish(); this.emit()
  }
  kick(id) {
    this.conns.get(id)?.send({ t: 'denied', why: 'The host removed you.' })
    setTimeout(() => this.conns.get(id)?.close(), 200)
  }

  // ---- guest ----
  join(code) {
    this.peer = new Peer()
    this.peer.on('open', () => {
      const conn = this.peer.connect(peerId(code), { reliable: true })
      this.hostConn = conn
      const timer = setTimeout(() => this.onError?.(`Couldn't find room ${code.toUpperCase()}. Check the code?`), 9000)
      conn.on('open', () => { clearTimeout(timer); conn.send({ t: 'join', name: this.name }) })
      conn.on('data', msg => {
        if (msg.t === 'you') this.myId = msg.id
        else if (msg.t === 'state') { this.state = msg.s; this.onState?.(this.view()) }
        else if (msg.t === 'denied') this.onError?.(msg.why)
      })
      conn.on('close', () => this.onError?.('The host closed the lobby.'))
    })
    this.peer.on('error', err => this.onError?.(friendly(err, code)))
  }

  // ---- both ----
  answer(i, a) {
    if (this.isHost) { this.recordAnswer('host', i, a); this.emit() }
    else this.hostConn?.send({ t: 'answer', i, a })
  }
  done() {
    if (this.isHost) { this.state.players.host.done = true; this.maybeFinish(); this.emit() }
    else this.hostConn?.send({ t: 'done' })
  }
  prompts() { return pickPrompts(this.state.seed, PARTY_COUNT) }

  view() { return { ...this.state, myId: this.myId, isHost: this.isHost } }
  emit() {
    for (const c of this.conns.values()) if (c.open) c.send({ t: 'state', s: this.state })
    this.onState?.(this.view())
  }
  leave() { try { this.peer?.destroy() } catch { /* already gone */ } }
}

function friendly(err, code) {
  if (err.type === 'peer-unavailable') return `Couldn't find room ${String(code || '').toUpperCase()}. Check the code?`
  if (err.type === 'browser-incompatible') return 'This browser does not support party mode.'
  if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') return 'Connection problem. Check your internet and try again.'
  return 'Something went wrong with the lobby. Try again.'
}
