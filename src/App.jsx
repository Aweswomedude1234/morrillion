import { useEffect, useMemo, useRef, useState } from 'react'
import { track } from '@vercel/analytics'
import CONFIG from './config.js'
import { judge, dailyPrompts, todayKey, puzzleNumber, shareText, rankFor, loadStats, saveDaily, streak, POINTS } from './engine.js'
import { Lobby, PARTY_COUNT } from './lobby.js'
import Meter from './Meter.jsx'

const SECONDS = 25
const siteUrl = () => window.location.origin

export default function App() {
  const params = new URLSearchParams(window.location.search)
  const [screen, setScreen] = useState(params.get('room') ? 'party' : 'home')
  return (
    <div className="shell">
      <header className="top">
        <button className="brand" onClick={() => setScreen('home')}>{CONFIG.icon} {CONFIG.name}</button>
      </header>
      {screen === 'home' && <Home go={setScreen} />}
      {screen === 'daily' && <Daily go={setScreen} />}
      {screen === 'party' && <Party go={setScreen} initialCode={params.get('room') || ''} />}
      {screen === 'how' && <How go={setScreen} />}
      <footer className="foot">{CONFIG.disclaimer}</footer>
    </div>
  )
}

function Home({ go }) {
  const stats = loadStats()
  const key = todayKey()
  const played = stats.days?.[key]
  return (
    <main className="card center">
      <h1 className="title">{CONFIG.name}</h1>
      <p className="tag">{CONFIG.tagline}</p>
      <div className="meter-wrap"><Meter score={played?.total || 0} /></div>
      <button className="btn primary" onClick={() => go('daily')}>{played ? `See today's result (${played.total} pts)` : `Play daily #${puzzleNumber()}`}</button>
      <button className="btn" onClick={() => go('party')}>Party mode: play with friends</button>
      <button className="btn ghost" onClick={() => go('how')}>How to play</button>
      <p className="small">Streak: {streak(stats)} 🔥 · New puzzle every midnight ET</p>
    </main>
  )
}

function How({ go }) {
  return (
    <main className="card">
      <h2>How to play</h2>
      <ol className="how">
        <li>Each prompt names a category. You get {SECONDS} seconds to type something that fits.</li>
        <li>Any correct answer scores, but the more obscure it is, the more points you get: {CONFIG.tierNames.slice(1).map((n, i) => `${n} ${POINTS[i + 1]}`).join(' · ')}.</li>
        <li>{CONFIG.goalLine}</li>
        <li>Party mode: {PARTY_COUNT} prompts, everyone plays at once. If two players give the same answer, both get half points.</li>
      </ol>
      <button className="btn primary" onClick={() => go('home')}>Got it</button>
    </main>
  )
}

/** Plays a list of prompts. Calls onAnswer(i, text, verdict) after each and onFinish(results) at the end. */
function Round({ prompts, onAnswer, onFinish, judgeLocal = true }) {
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [left, setLeft] = useState(SECONDS)
  const [feedback, setFeedback] = useState(null)
  const results = useRef([])
  const input = useRef(null)
  const locked = useRef(false)

  useEffect(() => {
    if (feedback) return
    locked.current = false
    setLeft(SECONDS)
    input.current?.focus()
    const started = Date.now()
    const t = setInterval(() => {
      const rem = SECONDS - Math.floor((Date.now() - started) / 1000)
      setLeft(Math.max(0, rem))
      if (rem <= 0) submit(true)
    }, 200)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, feedback])

  function submit(timeout = false) {
    if (locked.current) return
    locked.current = true
    const raw = timeout ? '' : text
    const v = judgeLocal ? judge(prompts[i], raw) : { tier: 0, points: 0 }
    const r = { prompt: prompts[i].q, text: raw, ...v, timeout }
    results.current[i] = r
    onAnswer?.(i, raw, v)
    setFeedback(r)
    setTimeout(() => {
      setFeedback(null); setText('')
      if (i + 1 >= prompts.length) onFinish(results.current)
      else setI(i + 1)
    }, 1500)
  }

  const total = results.current.reduce((s, r) => s + (r?.points || 0), 0)
  return (
    <main className="card game">
      <div className="row">
        <span className="pill">{i + 1} / {prompts.length}</span>
        <span className={`pill ${left <= 5 ? 'hot' : ''}`}>⏱ {left}s</span>
        <span className="pill">{total} pts</span>
      </div>
      <div className="game-body">
        <Meter score={total} compact />
        <div className="game-main">
          <h2 className="prompt">{prompts[i].q}</h2>
          {feedback ? (
            <div className={`verdict tier${feedback.tier}`}>
              {feedback.tier > 0
                ? <><b>{CONFIG.tierNames[feedback.tier]}</b> +{feedback.points}<div className="small">{feedback.canonical}</div></>
                : <><b>{feedback.timeout ? "Time's up" : feedback.reason === 'blank' ? 'Skipped' : 'Not on our list'}</b> +0</>}
            </div>
          ) : (
            <form onSubmit={e => { e.preventDefault(); submit() }}>
              <input ref={input} className="answer" value={text} onChange={e => setText(e.target.value)} placeholder="Type an answer…" autoComplete="off" autoCapitalize="off" spellCheck="false" maxLength={60} />
              <button className="btn primary" type="submit">Lock it in</button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}

function Daily({ go }) {
  const key = todayKey()
  const prompts = useMemo(() => dailyPrompts(key), [key])
  const [done, setDone] = useState(() => loadStats().days?.[key] || null)
  if (!done) {
    return <Round prompts={prompts} onFinish={results => {
      const total = results.reduce((s, r) => s + r.points, 0)
      const entry = { total, results: results.map(r => ({ prompt: r.prompt, text: r.text, canonical: r.canonical, tier: r.tier, points: r.points })) }
      saveDaily(key, entry); setDone(entry)
      track('daily_complete', { score: total, puzzle: puzzleNumber(key) })
    }} />
  }
  return <Results entry={done} label={`#${puzzleNumber(key)}`} go={go} />
}

function Results({ entry, label, go }) {
  const rank = rankFor(entry.total)
  const [msg, setMsg] = useState('')
  async function share() {
    const text = shareText({ results: entry.results, total: entry.total, label, url: siteUrl() })
    track('share', { where: 'daily' })
    try {
      if (navigator.share) { await navigator.share({ text }); return }
      await navigator.clipboard.writeText(text); setMsg('Copied! Paste it in the group chat.')
    } catch { setMsg('Could not share automatically. Copy this:\n' + text) }
  }
  return (
    <main className="card center">
      <h2>{CONFIG.name} {label}</h2>
      <div className="meter-wrap"><Meter score={entry.total} /></div>
      <p className="big">{entry.total} pts</p>
      <p className="rank">{rank.title}</p>
      <ul className="answers">
        {entry.results.map((r, i) => (
          <li key={i}><span>{CONFIG.tierEmoji[r.tier]}</span><span className="q">{r.prompt}</span><span className="a">{r.canonical || r.text || '—'}</span><span>+{r.points}</span></li>
        ))}
      </ul>
      <button className="btn primary" onClick={share}>Share result</button>
      {msg && <p className="small pre">{msg}</p>}
      <button className="btn" onClick={() => go('party')}>Challenge friends in party mode</button>
      <p className="small">Next puzzle at midnight ET.</p>
    </main>
  )
}

// ---------------- Party mode ----------------
function Party({ go, initialCode }) {
  const [name, setName] = useState(() => { try { return localStorage.getItem(CONFIG.slug + ':name') || '' } catch { return '' } })
  const [code, setCode] = useState(initialCode.toUpperCase())
  const [view, setView] = useState(null)
  const [error, setError] = useState('')
  const [connecting, setConnecting] = useState(false)
  const lobby = useRef(null)
  const [playingRound, setPlayingRound] = useState(0)

  useEffect(() => () => lobby.current?.leave(), [])

  function start(asHost) {
    if (!name.trim()) { setError('Pick a name first.'); return }
    if (!asHost && code.trim().length !== 4) { setError('Room codes are 4 letters.'); return }
    try { localStorage.setItem(CONFIG.slug + ':name', name.trim()) } catch { /* ignore */ }
    setError(''); setConnecting(true)
    const l = new Lobby({ name: name.trim(), onState: v => { setConnecting(false); setView(v) }, onError: e => { setConnecting(false); setError(e) } })
    lobby.current = l
    if (asHost) { l.host(); track('lobby_create') } else { l.join(code.trim()); track('lobby_join') }
  }
  function leave() { lobby.current?.leave(); lobby.current = null; setView(null); window.history.replaceState(null, '', '/') }

  if (!view) {
    return (
      <main className="card center">
        <h2>Party mode</h2>
        <p className="small">Up to 12 players. Same prompts, same clock. If you match someone's answer, you both get half points.</p>
        <input className="answer" placeholder="Your name" value={name} maxLength={18} onChange={e => setName(e.target.value)} />
        <button className="btn primary" disabled={connecting} onClick={() => start(true)}>Create a lobby</button>
        <div className="or">or join one</div>
        <div className="join">
          <input className="answer code" placeholder="CODE" value={code} maxLength={4} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
          <button className="btn" disabled={connecting} onClick={() => start(false)}>Join</button>
        </div>
        {connecting && <p className="small">Connecting…</p>}
        {error && <p className="error">{error}</p>}
        <button className="btn ghost" onClick={() => go('home')}>Back</button>
      </main>
    )
  }

  const me = view.players[view.myId]
  const players = Object.entries(view.players)
  const link = `${siteUrl()}/?room=${view.code}`

  if (view.phase === 'playing' && me && !me.done && playingRound !== view.round) {
    const prompts = lobby.current.prompts()
    return <Round key={view.round} prompts={prompts}
      onAnswer={(i, text) => lobby.current.answer(i, { text })}
      onFinish={() => { lobby.current.done(); setPlayingRound(view.round) }} />
  }

  async function invite() {
    track('share', { where: 'lobby' })
    try {
      if (navigator.share) await navigator.share({ text: `Join my ${CONFIG.name} lobby: ${view.code}`, url: link })
      else { await navigator.clipboard.writeText(link); setError('Invite link copied!') }
    } catch { /* user cancelled */ }
  }

  return (
    <main className="card">
      <div className="row"><h2>Lobby <span className="code-big">{view.code}</span></h2><button className="btn ghost sm" onClick={leave}>Leave</button></div>
      <button className="btn" onClick={invite}>Invite friends (share link)</button>

      {view.phase === 'waiting' && <p className="small">Waiting for players. {view.isHost ? 'Start when everyone is in.' : 'The host will start the round.'}</p>}
      {view.phase === 'playing' && <p className="small">Round {view.round} in progress. You'll see results when everyone's done.</p>}

      {view.phase === 'results' && view.final && <RoundResults view={view} />}

      <h3>Players ({players.length}/12)</h3>
      <ul className="players">
        {players.map(([id, p]) => (
          <li key={id}>
            <span>{p.host ? '👑 ' : ''}{p.name}{id === view.myId ? ' (you)' : ''}</span>
            <span className="small">{view.phase === 'playing' ? (p.done ? 'done ✓' : `answering ${Math.min((p.answers || []).filter(Boolean).length + 1, PARTY_COUNT)}/${PARTY_COUNT}`) : ''}</span>
            {view.isHost && id !== 'host' && <button className="btn ghost sm" onClick={() => lobby.current.kick(id)}>remove</button>}
          </li>
        ))}
      </ul>
      {view.isHost && view.phase !== 'playing' && <button className="btn primary" onClick={() => lobby.current.startRound()}>{view.round ? 'Next round' : 'Start round'}</button>}
      {view.isHost && view.phase === 'playing' && <button className="btn ghost" onClick={() => lobby.current.endRoundNow()}>End round now</button>}
      {error && <p className="error">{error}</p>}
    </main>
  )
}

function RoundResults({ view }) {
  const rows = Object.entries(view.final).map(([id, r]) => ({ id, name: view.players[id]?.name || 'Left', ...r })).sort((a, b) => b.total - a.total)
  const mine = view.final[view.myId]
  return (
    <section className="results">
      <h3>Round {view.round} results</h3>
      <ol className="board">
        {rows.map((r, i) => <li key={r.id} className={r.id === view.myId ? 'me' : ''}><span>{['🥇', '🥈', '🥉'][i] || `${i + 1}.`} {r.name}</span><b>{r.total}</b></li>)}
      </ol>
      {mine && (
        <ul className="answers">
          {mine.detail.map((a, i) => <li key={i}><span>{CONFIG.tierEmoji[a?.tier || 0]}</span><span className="a">{a?.canonical || a?.text || '—'}</span><span>{a?.shared ? 'shared ½' : ''}</span><span>+{a?.final || 0}</span></li>)}
        </ul>
      )}
    </section>
  )
}
