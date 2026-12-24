import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@vercel/analytics'
import CONFIG from './config.js'
import { judge, dailyPrompts, unlimitedPrompts, todayKey, puzzleNumber, shareText, rankFor, loadStats, saveDaily, streak, POINTS, uid } from './engine.js'
import { recordAnswer, finishDaily, listRooms, quickMatch } from './api.js'
import { Party, START_HEARTS, PEARLS_FOR_HEART } from './party.js'
import Scene from './Scene.jsx'

const SECONDS = 25
const W = CONFIG.world
const fmt = pts => `${Math.round(pts * W.perPoint).toLocaleString()}${W.short}`
const getName = () => { try { return localStorage.getItem(CONFIG.slug + ':name') || '' } catch { return '' } }
const setNameLS = n => { try { localStorage.setItem(CONFIG.slug + ':name', n) } catch { /* ignore */ } }

export default function App() {
  const params = new URLSearchParams(window.location.search)
  const [screen, setScreen] = useState(params.get('room') ? 'party' : 'home')
  const [mode, setMode] = useState('daily')
  const go = (s, m) => { if (m) setMode(m); setScreen(s); window.scrollTo(0, 0) }
  return (
    <div className={`app ${screen}`}>
      {screen === 'home' && <Home go={go} />}
      {screen === 'dive' && <Dive key={mode + Date.now()} mode={mode} go={go} />}
      {screen === 'party' && <PartyScreen go={go} initialCode={(params.get('room') || '').toUpperCase()} />}
    </div>
  )
}

// ---------------- HOME ----------------
function Home({ go }) {
  const stats = loadStats(), key = todayKey(), played = stats.days?.[key]
  const [online, setOnline] = useState(null)
  const [how, setHow] = useState(false)
  useEffect(() => { listRooms().then(r => { if (!r.offline) setOnline(r.online) }) }, [])
  return (
    <>
      <Scene score={0} home />
      <main className="home-ui">
        <h1 className="title">{CONFIG.name.toUpperCase()}</h1>
        <div className="sub">{CONFIG.subtitle}</div>
        <div className="rule">7 prompts · 25 seconds each · rarer answers {W.verb}</div>
        <div className="menu">
          <button className="panel party-card" onClick={() => go('party')}>
            <span className="badge">LIVE</span>
            <span className="pc-title">{CONFIG.party.icon} {CONFIG.party.name.toUpperCase()}</span>
            <span className="pc-meta">{online ? `${online} playing` : 'play with friends'}</span>
          </button>
          <button className="panel btn main" onClick={() => go('dive', 'daily')}>{played ? `▸ TODAY'S RESULT · ${played.total}` : CONFIG.startLabel}</button>
          <div className="row">
            <button className="panel btn" onClick={() => go('dive', 'unlimited')}>UNLIMITED ∞</button>
            <button className="panel btn" onClick={() => setHow(true)}>HOW TO PLAY</button>
          </div>
          <div className="meta"><span>#{puzzleNumber()} · {key}</span><span>🔥 STREAK {streak(stats)}</span><span>NEW AT MIDNIGHT ET</span></div>
        </div>
      </main>
      {how && <HowTo onClose={() => setHow(false)} />}
    </>
  )
}

function HowTo({ onClose }) {
  return (
    <div className="modal" onClick={onClose}>
      <div className="panel modal-box" onClick={e => e.stopPropagation()}>
        <h2>HOW TO PLAY</h2>
        <ol>
          <li>7 prompts a day, same for everyone. 25 seconds each.</li>
          <li>Type anything that fits. Wrong answers don't end your turn: keep guessing until the clock runs out.</li>
          <li>Rarer answers {W.verb}: {CONFIG.tiers.slice(1).map((t, i) => `${t.name} ${POINTS[i + 1]}`).join(' · ')}.</li>
          <li>{CONFIG.tiers[5].name}: a deep answer nobody else has given today.</li>
          <li>{CONFIG.party.name}: hot potato. Answer before the {CONFIG.party.bomb} pops on you, no repeats, rare answers earn hearts.</li>
        </ol>
        <button className="panel btn main" onClick={onClose}>GOT IT</button>
      </div>
    </div>
  )
}

// ---------------- DIVE (daily or unlimited) ----------------
function Dive({ mode, go }) {
  const key = todayKey()
  const daily = mode === 'daily'
  const prompts = useMemo(() => daily ? dailyPrompts(key) : unlimitedPrompts(), [daily, key])
  const prior = daily ? loadStats().days?.[key] : null
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState(prior ? 'done' : 'ready') // ready -> prompt -> moving -> card -> ... -> done
  const [results, setResults] = useState(prior?.results || [])
  const [text, setText] = useState('')
  const [left, setLeft] = useState(SECONDS)
  const [miss, setMiss] = useState('')
  const [shake, setShake] = useState(0)
  const tries = useRef([])
  const input = useRef(null)
  const total = results.reduce((s, r) => s + (r?.points || 0), 0)

  useEffect(() => { if (phase === 'ready') { const t = setTimeout(() => setPhase('prompt'), 1400); return () => clearTimeout(t) } }, [phase])
  useEffect(() => {
    if (phase !== 'prompt') return
    setLeft(SECONDS); setMiss(''); tries.current = []; setTimeout(() => input.current?.focus(), 50)
    const start = Date.now()
    const t = setInterval(() => { const rem = SECONDS - Math.floor((Date.now() - start) / 1000); setLeft(Math.max(0, rem)); if (rem <= 0) { clearInterval(t); land(null) } }, 200)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, i])

  async function submit(e) {
    e.preventDefault()
    if (phase !== 'prompt' || !text.trim()) return
    const v = judge(prompts[i], text)
    if (v.tier === 0) { tries.current.push(text); setMiss(`“${text.trim()}”: ${CONFIG.missLine}`); setShake(s => s + 1); setText(''); return }
    land({ ...v, text })
  }
  async function land(v) {
    const p = prompts[i]
    let r = v ? { prompt: p.q, id: p.id, text: v.text.trim(), canonical: v.canonical, tier: v.tier, points: v.points } : { prompt: p.q, id: p.id, text: tries.current.at(-1) || '', canonical: null, tier: 0, points: 0, timeout: true }
    setPhase('moving'); setText('')
    if (v && daily) {
      const c = await recordAnswer(key, p.id, v.canonical)
      if (!c.offline) { r.others = c.before; if (v.tier === 4 && c.before === 0) { r.tier = 5; r.points = POINTS[5] } }
    }
    setResults(prev => { const n = [...prev]; n[i] = r; return n })
    setTimeout(() => setPhase('card'), v ? 1900 : 600)
  }
  function next() {
    if (i + 1 >= prompts.length) {
      setPhase('done')
      if (daily) { saveDaily(key, { total, results }); track('daily_complete', { score: total }) } else track('unlimited_complete', { score: total })
    } else { setI(i + 1); setPhase('prompt') }
  }

  const r = results[i]
  const riding = phase === 'moving' && r?.tier > 0 ? (r.canonical || r.text) : ''
  if (phase === 'done') return <Results results={results} daily={daily} go={go} prompts={prompts} />
  return (
    <>
      <Scene score={phase === 'ready' || phase === 'prompt' ? results.slice(0, i).reduce((s, x) => s + (x?.points || 0), 0) : total} label={riding} />
      <Hud depth={phase === 'prompt' || phase === 'ready' ? results.slice(0, i).reduce((s, x) => s + (x?.points || 0), 0) : total} total={total} results={results} i={i} go={go} mode={mode} />
      {phase === 'ready' && <div className="toast-bar">{CONFIG.readyLine}</div>}
      {phase === 'prompt' && (
        <>
          <div className="panel prompt-card">
            <small>PROMPT {i + 1} OF 7{!daily && ' · UNLIMITED'}</small>
            <h2>{prompts[i].q}</h2>
            <div className="verb">{W.arrow} rarer answers {W.verb} {W.arrow}</div>
            {prompts[i].hint && <div className="hint">{prompts[i].hint}</div>}
          </div>
          <form className={`answer-bar ${shake ? 'shake' + (shake % 2) : ''}`} onSubmit={submit}>
            <div className="ring" style={{ '--p': left / SECONDS }}><i>{left}</i></div>
            <div className="field-wrap">
              <input ref={input} className="panel field" value={text} onChange={e => setText(e.target.value)} placeholder="type one answer…" autoComplete="off" autoCapitalize="off" spellCheck="false" maxLength={60} />
              {miss && <div className="miss">{miss}</div>}
            </div>
            <button className="panel btn main go">{CONFIG.goLabel}</button>
          </form>
        </>
      )}
      {phase === 'card' && r && <ResultCard r={r} onNext={next} last={i + 1 >= prompts.length} />}
    </>
  )
}

function Hud({ depth, total, results, i, go, mode }) {
  return (
    <>
      <button className="panel icon-btn home-btn" onClick={() => go('home')} aria-label="Home">⌂</button>
      <div className="panel hud left"><small>{W.hud}</small><b>{fmt(depth)}</b></div>
      <div className="pips">{Array.from({ length: 7 }, (_, k) => <span key={k} className={`panel t${results[k]?.tier ?? 'x'} ${k === i ? 'cur' : ''}`} />)}<small>PROMPT {Math.min(i + 1, 7)} OF 7</small></div>
      <div className="panel hud right"><small>SCORE</small><b>{total}</b></div>
    </>
  )
}

function ResultCard({ r, onNext, last }) {
  const t = CONFIG.tiers[r.tier]
  return (
    <div className="result-card">
      <div className="tier-icon">{t.icon}</div>
      <div className={`tier-name t${r.tier}`}>{t.name.toUpperCase()}</div>
      <div className="quote">{r.tier ? `“${r.canonical}”` : r.text ? `“${r.text}”` : '—'}</div>
      <div className="pts">{r.tier ? <><b>+{r.points} PTS</b> · {W.move} {fmt(r.points)}</> : '+0 PTS'}</div>
      <div className="flavor">{r.tier ? t.line : r.timeout && !r.text ? CONFIG.timeoutLine : CONFIG.missFinal}</div>
      {r.others != null && r.tier > 0 && <div className="others">{r.others === 0 ? 'nobody else has said this today' : `${r.others.toLocaleString()} other player${r.others === 1 ? '' : 's'} said this today`}</div>}
      <button className="panel btn main next" autoFocus onClick={onNext}>{last ? CONFIG.finishLabel : CONFIG.nextLabel}</button>
    </div>
  )
}

// ---------------- RESULTS ----------------
function Results({ results, daily, go, prompts }) {
  const key = todayKey()
  const total = results.reduce((s, r) => s + (r?.points || 0), 0)
  const rank = rankFor(total)
  const [srv, setSrv] = useState(null)
  const [name, setName] = useState(getName())
  const [msg, setMsg] = useState('')
  const [left, setLeft] = useState('')
  const me = useMemo(uid, [])

  useEffect(() => {
    if (!daily) return
    finishDaily(key, prompts.map(p => p.id), me, total, getName()).then(r => !r.offline && setSrv(r))
  }, [daily])
  useEffect(() => {
    const t = setInterval(() => {
      const now = new Date(), et = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }))
      const s = 86400 - (et.getHours() * 3600 + et.getMinutes() * 60 + et.getSeconds())
      setLeft(`${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`)
    }, 1000); return () => clearInterval(t)
  }, [])

  async function share(copyOnly) {
    const text = shareText({ results, total, label: daily ? `#${puzzleNumber(key)}` : '∞', url: window.location.origin })
    track('share', { where: 'results' })
    try {
      if (!copyOnly && navigator.share) { await navigator.share({ text }); return }
      await navigator.clipboard.writeText(text); setMsg('Copied. Paste it in the group chat.')
    } catch { setMsg(text) }
  }
  async function saveName() {
    const n = name.trim().slice(0, 18); if (!n) return
    setNameLS(n); const r = await finishDaily(key, prompts.map(p => p.id), me, total, n); if (!r.offline) setSrv(r); setMsg('Name saved to the leaderboard.')
  }
  const pct = srv && srv.total > 1 ? Math.round((srv.below / (srv.total - 1)) * 100) : null
  const maxH = srv ? Math.max(1, ...srv.hist) : 1
  const stats = loadStats()
  return (
    <>
      <Scene score={total} />
      <div className="results-wrap">
        <div className="panel results">
          <div className="res-head"><span className="brand">{CONFIG.name.toUpperCase()}</span><span>{daily ? `#${puzzleNumber(key)} COMPLETE` : 'UNLIMITED RUN'}</span></div>
          <div className="big-score">{total}<small>{fmt(total)}</small></div>
          <div className="rank-title">{rank.title}</div>
          {srv && srv.total > 0 && <>
            <div className="hist">{srv.hist.map((h, k) => <span key={k} className={Math.min(9, Math.floor(total / 75)) === k ? 'me' : ''} style={{ height: `${8 + (h / maxH) * 60}px` }} />)}</div>
            <div className="pct">{pct != null ? `BETTER THAN ${pct}% OF TODAY'S ${srv.total.toLocaleString()} PLAYERS` : `YOU'RE ONE OF THE FIRST PLAYERS TODAY`} · #{srv.rank}</div>
          </>}
          <h3>{W.logName} <small>{W.logHint}</small></h3>
          <div className="dive-log">{results.map((r, k) => <div key={k} className="col"><span className={`bar t${r?.tier || 0}`} style={{ height: `${(r?.points || 0) * 0.7 + 4}px` }} /><i>{k + 1}</i></div>)}</div>
          <h3>THE CATCH</h3>
          <ul className="catch">
            {results.map((r, k) => {
              const c = srv?.counts?.[r?.id]; const n = c && r?.canonical ? (c[r.canonical.toLowerCase()] || 1) - 1 : null
              return <li key={k}><span className="n">{k + 1}</span><span className="q">{r?.prompt}</span><span className="a">{r?.canonical || (r?.text ? `“${r.text}”` : '—')}</span><span className="o">{n != null ? `${n.toLocaleString()} others` : ''}</span><b className={`t${r?.tier || 0}`}>+{r?.points || 0}</b></li>
            })}
          </ul>
          <h3>THE BEARING</h3>
          <ul className="bearing">{CONFIG.ranks.map((b, k) => <li key={k} className={b === rank ? 'on' : ''}><span>{b.min}{CONFIG.ranks[k + 1] ? `–${CONFIG.ranks[k + 1].min - 1}` : '+'}</span>{b.title}</li>)}</ul>
          <div className="row">
            <button className="panel btn main" onClick={() => share(false)}>SHARE…</button>
            <button className="panel btn" onClick={() => share(true)}>COPY RESULT</button>
          </div>
          {msg && <p className="note">{msg}</p>}
          <div className="row">
            <button className="panel btn" onClick={() => go('dive', 'unlimited')}>KEEP GOING ∞</button>
            <button className="panel btn" onClick={() => go('party')}>{CONFIG.party.icon} {CONFIG.party.name.toUpperCase()}</button>
          </div>
          {daily && srv && <>
            <h3>TODAY'S LEADERBOARD</h3>
            <ol className="board">{srv.top.map((p, k) => <li key={k} className={p.me ? 'me' : ''}><span>#{k + 1} {p.name}</span><b>{p.score}</b></li>)}</ol>
            <div className="join"><input className="panel field" placeholder="your leaderboard name" value={name} maxLength={18} onChange={e => setName(e.target.value)} /><button className="panel btn" onClick={saveName}>SAVE</button></div>
          </>}
          <div className="logbook">STREAK {streak(stats)} · PLAYED {Object.keys(stats.days || {}).length} · NEXT IN {left}</div>
          <button className="panel btn ghost" onClick={() => go('home')}>HOME</button>
        </div>
      </div>
    </>
  )
}

// ---------------- PARTY (hot potato) ----------------
const SIZES = [{ label: '1V1', size: 2 }, { label: '3S', size: 3 }, { label: '4–6', size: 6 }, { label: '8–10', size: 10 }]

function PartyScreen({ go, initialCode }) {
  const [name, setName] = useState(getName())
  const [size, setSize] = useState(6)
  const [code, setCode] = useState(initialCode)
  const [isPublic, setPublic] = useState(true)
  const [rooms, setRooms] = useState([])
  const [online, setOnline] = useState(0)
  const [view, setView] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [how, setHow] = useState(false)
  const party = useRef(null)

  useEffect(() => () => party.current?.leave(), [])
  useEffect(() => {
    if (view) return
    const load = () => listRooms().then(r => { setRooms(r.rooms || []); setOnline(r.online || 0) })
    load(); const t = setInterval(load, 5000); return () => clearInterval(t)
  }, [view])
  useEffect(() => { if (initialCode && getName()) start('join', initialCode) }, []) // eslint-disable-line

  function make() {
    const n = name.trim() || `${CONFIG.party.guest} ${Math.floor(Math.random() * 900 + 100)}`
    setName(n); setNameLS(n); setError('')
    const p = new Party({ name: n, onState: v => { setBusy(''); setView(v) }, onError: e => { setBusy(''); setError(e); setView(null); party.current?.leave(); party.current = null }, onReject: (t, why) => setView(v => v && { ...v, reject: { t, why, at: Date.now() } }) })
    party.current?.leave(); party.current = p; return p
  }
  async function start(kind, joinCode) {
    if (kind === 'quick') {
      setBusy('Finding a room…'); track('party_quick', { size })
      const r = await quickMatch(size)
      if (r.code) make().join(r.code); else make().host({ size, isPublic: true, quick: true })
    } else if (kind === 'host') { setBusy('Opening your room…'); track('party_host'); make().host({ size, isPublic, quick: false }) }
    else {
      const c = (joinCode || code).trim().toUpperCase()
      if (c.length !== 4) return setError('Room codes are 4 letters.')
      setBusy(`Joining ${c}…`); track('party_join'); make().join(c)
    }
  }
  function leave() { party.current?.leave(); party.current = null; setView(null); window.history.replaceState(null, '', '/') }

  if (view) return <Room view={view} party={party.current} leave={leave} />
  return (
    <>
      <Scene score={0} home />
      <div className="party-wrap">
        <div className="party-head">
          <button className="panel icon-btn" onClick={() => go('home')}>⌂</button>
          <div><h1 className="title small">{CONFIG.name.toUpperCase()}</h1><div className="sub">{CONFIG.party.name.toUpperCase()}</div></div>
          <button className="panel icon-btn" onClick={() => setHow(true)}>?</button>
        </div>
        <p className="party-tag">{CONFIG.party.tagline}</p>
        <div className="party-grid">
          <div className="panel col">
            <h3>WHO'S PLAYING</h3>
            <input className="panel field" placeholder="your name" value={name} maxLength={18} onChange={e => setName(e.target.value)} />
            <h3>PLAY NOW</h3>
            <div className="seg">{SIZES.map(s => <button key={s.size} className={`panel ${size === s.size ? 'on' : ''}`} onClick={() => setSize(s.size)}>{s.label}</button>)}</div>
            <button className="panel btn main" disabled={!!busy} onClick={() => start('quick')}>▶ QUICK PLAY</button>
            <h3>HOST</h3>
            <div className="seg two"><button className={`panel ${isPublic ? 'on' : ''}`} onClick={() => setPublic(true)}>PUBLIC</button><button className={`panel ${!isPublic ? 'on' : ''}`} onClick={() => setPublic(false)}>PRIVATE</button></div>
            <button className="panel btn" disabled={!!busy} onClick={() => start('host')}>▼ HOST A ROOM ▼</button>
            <h3>JOIN BY CODE</h3>
            <div className="join"><input className="panel field code" placeholder="CODE" value={code} maxLength={4} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} /><button className="panel btn" disabled={!!busy} onClick={() => start('join')}>JOIN</button></div>
            {busy && <p className="note">{busy}</p>}
            {error && <p className="error">{error}</p>}
          </div>
          <div className="panel col rooms">
            <h3>PUBLIC ROOMS <small>{online ? `${online} online` : ''}</small></h3>
            {rooms.length === 0 && <p className="note">No public rooms right now. Quick play or host one!</p>}
            <ul>{rooms.map(r => (
              <li key={r.code}>
                <b className="rc">{r.code}</b><span className="rh">{r.host}<small>{r.count}/{r.size} · {r.status === 'lobby' ? 'IN THE LOBBY' : 'PLAYING'}</small></span>
                <button className="panel btn sm" disabled={r.status !== 'lobby' || r.count >= r.size || !!busy} onClick={() => start('join', r.code)}>{r.count >= r.size ? 'FULL' : r.status !== 'lobby' ? 'LIVE' : 'JOIN ▸'}</button>
              </li>))}</ul>
          </div>
        </div>
      </div>
      {how && <HowTo onClose={() => setHow(false)} />}
    </>
  )
}

function Room({ view, party, leave }) {
  const [text, setText] = useState('')
  const [now, setNow] = useState(Date.now())
  const [rejectMsg, setRejectMsg] = useState('')
  const input = useRef(null)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(t) }, [])
  useEffect(() => { if (view.reject) { setRejectMsg(`“${view.reject.t}”: ${view.reject.why}`); const t = setTimeout(() => setRejectMsg(''), 2200); return () => clearTimeout(t) } }, [view.reject?.at])
  const mine = view.holder === view.myId
  useEffect(() => { if (mine) setTimeout(() => input.current?.focus(), 30) }, [mine, view.holder])
  const players = (view.order?.length ? view.order : Object.keys(view.players)).filter(id => view.players[id])
  const link = `${window.location.origin}/?room=${view.code}`
  const remain = view.localDeadline ? Math.max(0, view.localDeadline - now) : 0
  const auto = view.localAuto ? Math.max(0, Math.ceil((view.localAuto - now) / 1000)) : 0
  async function invite() {
    track('share', { where: 'room' })
    try { if (navigator.share) await navigator.share({ text: `Join my ${CONFIG.name} ${CONFIG.party.name} room: ${view.code}`, url: link }); else await navigator.clipboard.writeText(link) } catch { /* cancelled */ }
  }
  function send(e) { e.preventDefault(); if (!text.trim()) return; party.send(text); setText('') }

  return (
    <>
      <Scene score={0} home />
      <div className="room-wrap">
        <div className="party-head">
          <button className="panel btn sm" onClick={leave}>LEAVE</button>
          <div className="room-code">ROOM <b>{view.code}</b><small>{view.public ? 'PUBLIC' : 'PRIVATE'} · {players.length}/{view.size}</small></div>
          <button className="panel btn sm" onClick={invite}>INVITE</button>
        </div>

        {view.phase === 'playing' && view.prompt && (
          <div className="panel prompt-card room-prompt">
            <small>PASS THE {CONFIG.party.bomb.toUpperCase()} · NO REPEATS</small>
            <h2>{view.prompt.q}</h2>
            {view.prompt.hint && <div className="hint">{view.prompt.hint}</div>}
          </div>
        )}

        <div className="circle">
          {players.map((id, k) => {
            const p = view.players[id], ang = (k / players.length) * Math.PI * 2 - Math.PI / 2
            return (
              <div key={id} className={`seat ${view.holder === id ? 'holder' : ''} ${p.out ? 'out' : ''} ${id === view.myId ? 'me' : ''}`} style={{ left: `${50 + Math.cos(ang) * 40}%`, top: `${50 + Math.sin(ang) * 38}%` }}>
                <div className="seat-name">{p.host ? '👑 ' : ''}{p.name}</div>
                {view.phase !== 'lobby' && <div className="seat-stats">{'❤'.repeat(Math.max(0, p.hearts))}{'·'.repeat(Math.max(0, START_HEARTS - p.hearts))} <span>{'◆'.repeat(p.pearls)}{'◇'.repeat(PEARLS_FOR_HEART - p.pearls)}</span></div>}
                {view.isHost && view.phase === 'lobby' && id !== 'host' && <button className="kick" onClick={() => party.kick(id)}>×</button>}
              </div>
            )
          })}
          {view.phase === 'playing' && <div className={`bomb ${remain < 3000 ? 'hot' : ''}`} key={view.holder}><span>{CONFIG.party.bombIcon}</span><i style={{ '--p': Math.min(1, remain / 14000) }} /></div>}
          {view.phase === 'lobby' && <div className="center-msg">{players.length < 2 ? 'Waiting for players…' : view.quick ? `Starting in ${auto || '…'}s` : view.isHost ? 'Start when everyone’s in' : 'Waiting for the host to start'}</div>}
          {view.phase === 'over' && <div className="center-msg big">{view.winner ? `🏆 ${view.winner} wins!` : 'Game over'}</div>}
        </div>

        {view.phase === 'playing' && (
          <form className="answer-bar room-bar" onSubmit={send}>
            <input ref={input} className="panel field" value={text} disabled={!mine} onChange={e => setText(e.target.value)} placeholder={mine ? 'your turn: answer fast!' : `${view.players[view.holder]?.name || '…'} has the ${CONFIG.party.bomb}`} autoComplete="off" autoCapitalize="off" spellCheck="false" maxLength={60} />
            <button className="panel btn main go" disabled={!mine}>PASS ▸</button>
            {rejectMsg && <div className="miss">{rejectMsg}</div>}
          </form>
        )}
        {view.isHost && view.phase === 'lobby' && <button className="panel btn main wide" disabled={players.length < 2} onClick={() => party.start()}>START GAME</button>}
        {view.phase === 'over' && view.isHost && <button className="panel btn main wide" onClick={() => party.backToLobby()}>BACK TO LOBBY</button>}
        {view.phase === 'over' && !view.isHost && <p className="note center">Waiting for the host…</p>}

        <ul className="panel feed">{[...(view.log || [])].reverse().map((l, k) => <li key={k} className={l.pop ? 'pop' : ''}>{l.text}{l.tier ? <b className={`t${l.tier}`}> {CONFIG.tiers[l.tier].name}</b> : ''}{l.bonus}</li>)}</ul>
      </div>
    </>
  )
}
