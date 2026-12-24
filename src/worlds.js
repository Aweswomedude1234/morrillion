// Procedural pixel worlds. Each world is pre-painted once into a tall 320px-wide canvas,
// then the Scene component scrolls a camera over it and draws the moving avatar on top.
export const WW = 320

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
function grad(c, y0, y1, stops) { // banded (pixel) gradient between colour stops
  const n = Math.max(1, Math.round((y1 - y0) / 6))
  for (let i = 0; i < n; i++) { const t = i / (n - 1 || 1) * (stops.length - 1); const a = Math.floor(t), f = t - a; R(c, 0, y0 + i * (y1 - y0) / n, WW, (y1 - y0) / n + 1, mix(stops[a], stops[Math.min(a + 1, stops.length - 1)], Math.round(f * 3) / 3)) }
}
function mix(a, b, t) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
function cloud(c, x, y, s = 1, col = '#ffffff', sh = '#d9e6f2') { [[2,0,6,1],[1,1,9,1],[0,2,12,2],[1,4,10,1]].forEach(([a,b,w,h]) => R(c, x + a*2*s, y + b*2*s, w*2*s, h*2*s, col)); R(c, x + 2*s, y + 9*s, 18*s, 2*s, sh) }
function tree(c, x, y, d = '#2f6b33', l = '#4c8f45') { R(c, x+3, y+8, 2, 6, '#5b3b24'); R(c, x, y+2, 8, 7, d); R(c, x+1, y, 6, 2, d); R(c, x+1, y+2, 3, 3, l) }
const scaled = (c, x, y, k, fn) => { c.save(); c.translate(x, y); c.scale(k, k); fn(); c.restore() }
const speck = (c, r, y0, h, col, n) => { for (let i = 0; i < n; i++) R(c, r() * WW, y0 + r() * h, r() > .5 ? 2 : 1, 1, col) }

// ---------------- MORRILLION: climb a campus dorm tower ----------------
const morrillion = {
  dir: 'up', height: 1240, base: 1170, // base = avatar world-y at score 0
  paint(c) {
    const r = rng(7), H = this.height, g = 1180
    grad(c, 0, g, ['#05061a', '#0e1240', '#211f63', '#3d2a78', '#6a3680', '#a5436f', '#e1665d', '#f6ad66', '#f9d18a'])
    speck(c, r, 0, 700, '#fff6d6', 170)
    R(c, 250, 40, 12, 12, '#f3f0d8'); R(c, 252, 38, 8, 2, '#f3f0d8'); R(c, 254, 42, 3, 3, '#d8d4b8')
    ;[[30, 980], [210, 900], [90, 760], [240, 620], [40, 520]].forEach(([x, y], i) => cloud(c, x, y, i % 2 ? 1.2 : 1, i < 2 ? '#f7c3b0' : '#c9a3d6', i < 2 ? '#d98c8a' : '#9c7ab8'))
    for (let x = 0; x < WW; x += 14) { const h = 20 + r() * 40; R(c, x, g - h, 13, h, '#4a2f5e'); for (let k = 0; k < 8; k++) if (r() > .55) R(c, x + 2 + (k % 3) * 4, g - h + 4 + Math.floor(k / 3) * 7, 2, 2, '#f6b36a') }
    const tx = 120, tw = 80, top = 150
    R(c, tx + 26, top - 30, 28, 30, '#8d8d96'); R(c, tx + 38, top - 54, 3, 24, '#b0b0b8'); R(c, tx + 36, top - 58, 7, 5, '#ba0c2f')
    R(c, tx - 4, top - 6, tw + 8, 6, '#7d7d86')
    R(c, tx, top, tw, g - top, '#a9a9b2'); R(c, tx, top, 6, g - top, '#c4c4cc'); R(c, tx + tw - 6, top, 6, g - top, '#8a8a94')
    for (let fy = top + 8, f = 0; fy < g - 30; fy += 42, f++) {
      for (let wx = tx + 10; wx < tx + tw - 10; wx += 10) for (let row = 0; row < 3; row++) R(c, wx, fy + row * 12, 6, 8, r() > .5 ? '#ffd27a' : '#34405e')
      R(c, tx, fy + 38, tw, 2, f % 4 === 0 ? '#ba0c2f' : '#94949c')
    }
    R(c, tx + 30, g - 26, 20, 26, '#2a2a33'); R(c, tx + 32, g - 24, 16, 24, '#ffcf7a')
    R(c, 0, g, WW, H - g, '#3f7a3a'); for (let y = g; y < H; y += 4) for (let x = (y / 2) % 4; x < WW; x += 4) R(c, x, y, 2, 2, '#4b8a43')
    R(c, 0, g + 30, WW, 14, '#c9b99a'); R(c, tx + 28, g, 24, 30, '#c9b99a')
    ;[12, 40, 70, 222, 250, 284].forEach(x => tree(c, x, g - 12))
    ;[100, 214].forEach(x => { R(c, x, g - 20, 2, 22, '#2a2a33'); R(c, x - 2, g - 23, 6, 4, '#ffe39a') })
  },
  avatar(c, x, y, t) { // a buckeye nut with a face, bobbing
    const b = Math.round(Math.sin(t / 180)) ; y += b
    R(c, x - 6, y - 7, 12, 12, '#5a3214'); R(c, x - 7, y - 5, 14, 8, '#5a3214'); R(c, x - 4, y - 5, 6, 5, '#c79a63')
    R(c, x - 3, y - 3, 1, 2, '#1a1a1a'); R(c, x + 1, y - 3, 1, 2, '#1a1a1a'); R(c, x + 2, y - 9, 3, 2, '#2f6b33')
  },
  ax: 206,
}

// ---------------- KRILLIHIO: fall through cursed "only in Ohio" layers ----------------
function pxText(c, str, x, y, col, s = 1) { // tiny 3x5 pixel font for signs
  const F = { A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',Y:'101101010010010','!':'010010010000010',' ':'000000000000000' }
  for (const ch of str) { const g = F[ch] || F[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') R(c, x + (i % 3) * s, y + Math.floor(i / 3) * s, s, s, col); x += 4 * s }
}
const krillihio = {
  dir: 'down', height: 1360, base: 116,
  paint(c) {
    const r = rng(5), H = this.height
    // surface: an eerie Ohio sky with a sun that has a face and TWO moons
    grad(c, 0, 104, ['#3a2a5e', '#7a4a8a', '#d97a6a', '#f2b66a'])
    R(c, 250, 12, 20, 20, '#ffd65a'); R(c, 254, 18, 3, 3, '#3a2a1a'); R(c, 263, 18, 3, 3, '#3a2a1a'); R(c, 255, 25, 10, 2, '#3a2a1a'); R(c, 253, 24, 2, 1, '#3a2a1a'); R(c, 265, 24, 2, 1, '#3a2a1a')
    R(c, 30, 14, 8, 8, '#e8e4ff'); R(c, 46, 22, 6, 6, '#e8e4ff')
    speck(c, r, 0, 50, '#fff3c4', 30)
    // UFO beaming a cow out of the cornfield
    R(c, 150, 20, 30, 6, '#9aa4b2'); R(c, 157, 15, 16, 6, '#7fe0ff'); R(c, 152, 26, 26, 2, '#5d6672'); for (let x = 153; x < 178; x += 6) R(c, x, 22, 2, 2, '#ffe35a')
    c.globalAlpha = .25; for (let i = 0; i < 60; i++) R(c, 160 - i / 6, 28 + i, 10 + i / 3, 1, '#b8ff8a'); c.globalAlpha = 1
    R(c, 157, 56, 12, 7, '#f4f4f4'); R(c, 160, 58, 3, 3, '#222'); R(c, 166, 57, 2, 2, '#222'); R(c, 169, 56, 3, 4, '#f4f4f4'); R(c, 158, 63, 2, 3, '#f4f4f4'); R(c, 166, 63, 2, 3, '#f4f4f4')
    // hills, a roller coaster silhouette, and a "WELCOME TO OHIO / GOOD LUCK" sign
    for (let x = 0; x < WW; x++) { const h = 10 + Math.sin(x / 26) * 5; R(c, x, 92 - h, 1, h + 4, '#5d8a4a') }
    for (let x = 200; x < 320; x += 2) { const y = 70 + Math.sin((x - 200) / 14) * 16; R(c, x, y, 2, 2, '#2a2040'); if (x % 10 === 0) R(c, x, y, 1, 92 - y, '#2a2040') }
    R(c, 8, 52, 70, 28, '#1f6b3a'); R(c, 10, 54, 66, 24, '#2a8a4c'); R(c, 20, 80, 3, 14, '#555'); R(c, 63, 80, 3, 14, '#555')
    pxText(c, 'WELCOME TO', 12, 57, '#fff'); pxText(c, 'OHIO', 26, 64, '#fff', 1); pxText(c, 'GOOD LUCK!', 12, 71, '#ffe35a')
    // corn, with a crop circle
    for (let y = 92; y < 114; y += 3) for (let x = 0; x < WW; x += 4) { R(c, x + (y % 2) * 2, y, 2, 3, '#5a9a32'); if (r() > .75) R(c, x + 1, y - 1, 1, 2, '#f2c94c') }
    c.fillStyle = '#c9a24a'; c.beginPath(); c.ellipse(110, 103, 22, 7, 0, 0, 7); c.fill(); c.fillStyle = '#5a9a32'; c.beginPath(); c.ellipse(110, 103, 14, 4, 0, 0, 7); c.fill()
    // underground layers, each with its own Ohio meme
    const layers = [['#5b3d24', 130], ['#8a5532', 150], ['#7a2010', 150], ['#4a5560', 150], ['#2c3138', 170], ['#3a2a12', 150], ['#1a1030', 160], ['#0a0612', 134]]
    let y = 114
    layers.forEach(([col, h]) => { R(c, 0, y, WW, h, col); for (let k = 0; k < h * 1.4; k++) R(c, r() * WW, y + r() * h, 2, 1, 'rgba(255,255,255,.08)'); R(c, 0, y, WW, 1, 'rgba(0,0,0,.35)'); y += h })
    // scattered Ohio junk: floating buckeyes, corn cobs, tiny OHIO flags
    for (let k = 0; k < 40; k++) { const x = 8 + r() * 300, yy = 140 + r() * 940, t = r()
      if (t < .4) { R(c, x, yy, 6, 5, '#5a3214'); R(c, x + 1, yy + 1, 3, 2, '#c79a63') }
      else if (t < .75) { R(c, x, yy, 3, 8, '#f2c94c'); R(c, x - 1, yy + 5, 1, 3, '#5a9a32'); R(c, x + 3, yy + 5, 1, 3, '#5a9a32') }
      else { R(c, x, yy, 1, 10, '#ccc'); R(c, x + 1, yy, 8, 5, '#c8102e'); R(c, x + 1, yy + 1, 3, 3, '#1f3a93') } }
    // 1) buried cursed buckeye wearing sunglasses
    scaled(c, -30, -170, 2, () => { const by = 170; R(c, 40, by, 18, 16, '#5a3214'); R(c, 38, by + 3, 22, 10, '#5a3214'); R(c, 44, by + 4, 8, 6, '#c79a63'); R(c, 41, by + 5, 16, 3, '#111'); R(c, 48, by + 5, 2, 1, '#111'); R(c, 46, by + 11, 6, 1, '#2a1a0a') })
    // 2) a Cincinnati-chili lava river (spaghetti, chili, cheese)
    for (let x = 0; x < WW; x += 1) { const yy = 420 + Math.sin(x / 9) * 4; R(c, x, yy, 1, 18, '#b5341e'); if (x % 3 === 0) R(c, x, yy - 2 + (x % 7), 1, 3, '#ffcc33'); if (x % 5 === 0) R(c, x, yy + 6 + (x % 4), 2, 1, '#f3e1a0') }
    R(c, 230, 400, 34, 14, '#e9e9e9'); R(c, 232, 398, 30, 4, '#b5341e'); R(c, 234, 396, 26, 3, '#ffcc33')
    // 3) the Loveland Frog, standing upright, holding a wand
    scaled(c, -180, -336, 1.6, () => { const fx = 236, fy = 560; R(c, fx, fy, 14, 12, '#4aa05a'); R(c, fx + 1, fy - 4, 4, 4, '#4aa05a'); R(c, fx + 9, fy - 4, 4, 4, '#4aa05a'); R(c, fx + 2, fy - 3, 2, 2, '#111'); R(c, fx + 10, fy - 3, 2, 2, '#111'); R(c, fx + 2, fy + 12, 4, 10, '#3a8a4a'); R(c, fx + 8, fy + 12, 4, 10, '#3a8a4a'); R(c, fx + 14, fy + 2, 8, 2, '#3a8a4a'); R(c, fx + 22, fy - 6, 1, 10, '#ffe35a'); R(c, fx + 21, fy - 8, 3, 3, '#fff') })
    // 4) a two-headed deer fossil
    scaled(c, -20, -480, 1.7, () => { const dx = 30, dy = 690; R(c, dx, dy, 30, 3, '#e8dcc0'); for (let i = 0; i < 5; i++) R(c, dx + 4 + i * 5, dy - 4, 1, 4, '#e8dcc0'); R(c, dx + 2, dy + 3, 2, 10, '#e8dcc0'); R(c, dx + 26, dy + 3, 2, 10, '#e8dcc0'); R(c, dx + 30, dy - 6, 6, 5, '#e8dcc0'); R(c, dx + 30, dy - 13, 6, 5, '#e8dcc0'); R(c, dx + 36, dy - 10, 3, 1, '#e8dcc0'); R(c, dx + 36, dy - 3, 3, 1, '#e8dcc0') })
    // 5) a lost roller-coaster loop deep in the rock
    c.strokeStyle = '#ff5a3a'; c.lineWidth = 2; c.beginPath(); c.arc(240, 800, 22, 0, 7); c.stroke(); R(c, 196, 822, 90, 2, '#ff5a3a'); R(c, 232, 776, 8, 5, '#ffe35a')
    // 6) a giant floating eye that watches you fall
    scaled(c, 100, -960, 2, () => { const ey = 960; R(c, 40, ey, 40, 20, '#f3f3f3'); R(c, 36, ey + 4, 48, 12, '#f3f3f3'); R(c, 52, ey + 3, 16, 14, '#3aa0ff'); R(c, 56, ey + 6, 8, 8, '#111'); R(c, 58, ey + 7, 2, 2, '#fff'); for (let i = 0; i < 6; i++) R(c, 40 + i * 7, ey - 3, 2, 3, '#f3f3f3') })
    // 7) the void: sparse glitch pixels and faces in the dark
    for (let k = 0; k < 90; k++) R(c, r() * WW, 1080 + r() * 140, 1, 1, r() > .5 ? '#ff3a6a' : '#7a5aff')
    for (let k = 0; k < 6; k++) { const x = 20 + r() * 270, yy = 1100 + r() * 100; R(c, x, yy, 2, 2, '#ff3a6a'); R(c, x + 6, yy, 2, 2, '#ff3a6a') }
    // 8) the Ohio final boss at the core
    const cx = 160, cy = 1290; c.globalAlpha = .9
    R(c, cx - 26, cy - 40, 52, 44, '#2a1a3a'); R(c, cx - 20, cy - 30, 10, 6, '#ff2a2a'); R(c, cx + 10, cy - 30, 10, 6, '#ff2a2a'); R(c, cx - 14, cy - 14, 28, 4, '#ff2a2a')
    for (let i = 0; i < 5; i++) R(c, cx - 24 + i * 12, cy - 52 + (i % 2) * 4, 6, 12, '#ffd65a')
    R(c, cx - 50, cy - 20, 24, 8, '#2a1a3a'); R(c, cx + 26, cy - 20, 24, 8, '#2a1a3a'); c.globalAlpha = 1
    pxText(c, 'FINAL BOSS', cx - 20, cy + 12, '#ffd65a')
  },
  avatar(c, x, y, t) { // a corn cob with a face, tumbling
    const w = Math.floor(t / 140) % 2
    R(c, x - 4, y - 9, 8, 18, '#f2c94c'); for (let yy = -8; yy < 9; yy += 3) for (let xx = -3; xx < 4; xx += 3) R(c, x + xx, y + yy, 2, 2, '#e0a92a')
    R(c, x - 6 - w, y + 3, 4, 7, '#5a9a32'); R(c, x + 2 + w, y + 3, 4, 7, '#5a9a32')
    R(c, x - 2, y - 4, 1, 2, '#3a2a1a'); R(c, x + 1, y - 4, 1, 2, '#3a2a1a'); R(c, x - 1, y, 3, 1, '#3a2a1a')
  },
  ax: 160,
}

// ---------------- SKIBILLION: fall down the brainrot rabbit hole ----------------
// Original absurd creatures (not from any game): baguette guy, top-hat potato, winged traffic cone, sock worm, toaster crab.
function creatures(c, r, y0, y1, n) {
  const baguette = (x, y) => { R(c, x, y, 6, 22, '#d9a45a'); for (let i = 2; i < 20; i += 5) R(c, x + 1, y + i, 4, 1, '#b07a35'); R(c, x - 1, y + 5, 8, 2, '#111'); R(c, x + 1, y + 10, 4, 1, '#7a3a1a'); R(c, x, y + 22, 2, 5, '#333'); R(c, x + 4, y + 22, 2, 5, '#333'); R(c, x - 1, y + 27, 3, 1, '#fff'); R(c, x + 4, y + 27, 3, 1, '#fff') }
  const potato = (x, y) => { R(c, x, y + 6, 14, 11, '#b8894a'); R(c, x + 1, y + 5, 12, 2, '#b8894a'); R(c, x + 3, y - 4, 8, 9, '#111'); R(c, x + 1, y + 4, 12, 2, '#111'); R(c, x + 3, y + 9, 2, 2, '#111'); R(c, x + 9, y + 9, 2, 2, '#111'); R(c, x + 5, y + 13, 4, 1, '#5a3a1a'); R(c, x + 2, y + 14, 1, 1, '#8a6a3a') }
  const cone = (x, y) => { R(c, x + 4, y, 4, 4, '#ff7a1a'); R(c, x + 3, y + 4, 6, 4, '#fff'); R(c, x + 2, y + 8, 8, 5, '#ff7a1a'); R(c, x, y + 13, 12, 2, '#333'); R(c, x - 6, y + 4, 6, 3, '#e9f2ff'); R(c, x + 12, y + 4, 6, 3, '#e9f2ff'); R(c, x + 4, y + 9, 1, 1, '#111'); R(c, x + 7, y + 9, 1, 1, '#111') }
  const sock = (x, y) => { R(c, x, y, 6, 16, '#e84a8a'); R(c, x, y + 4, 6, 2, '#fff'); R(c, x, y + 9, 6, 2, '#fff'); R(c, x - 4, y + 14, 10, 4, '#e84a8a'); R(c, x - 3, y + 15, 2, 2, '#fff'); R(c, x - 1, y + 15, 1, 1, '#111') }
  const toaster = (x, y) => { R(c, x, y + 4, 16, 10, '#c0c6cf'); R(c, x + 3, y + 1, 4, 4, '#d9a45a'); R(c, x + 9, y + 1, 4, 4, '#d9a45a'); R(c, x + 4, y + 7, 2, 2, '#111'); R(c, x + 10, y + 7, 2, 2, '#111'); R(c, x - 5, y + 8, 5, 2, '#e8463a'); R(c, x + 16, y + 8, 5, 2, '#e8463a'); R(c, x - 6, y + 6, 2, 2, '#e8463a'); R(c, x + 20, y + 6, 2, 2, '#e8463a'); for (let i = 0; i < 4; i++) R(c, x + 2 + i * 4, y + 14, 1, 3, '#e8463a') }
  const all = [baguette, potato, cone, sock, toaster]
  for (let i = 0; i < n; i++) { const x = 10 + r() * 290, y = y0 + r() * (y1 - y0); if (x > 132 && x < 188) continue; const f = all[Math.floor(r() * all.length)], k = r() > .7 ? 2 : 1; if (k === 1) f(x, y); else scaled(c, x, y, 2, () => f(0, 0)) }
}
const skibillion = {
  dir: 'down', height: 1320, base: 120,
  paint(c) {
    const r = rng(11), H = this.height
    grad(c, 0, H, ['#1a1033', '#24124a', '#2f1257', '#3b1467', '#1f0f3d', '#12081f', '#0b0612', '#2a2a08', '#3d3a0c'])
    R(c, 90, 0, 140, 100, '#0d0b18'); R(c, 96, 0, 128, 92, '#22d3ee'); R(c, 102, 8, 60, 6, '#ffffff'); R(c, 102, 20, 116, 40, '#f472b6'); R(c, 102, 66, 80, 4, '#ffffff'); R(c, 102, 74, 50, 4, '#ffffff'); R(c, 150, 94, 20, 2, '#444')
    speck(c, r, 100, H, '#c4b5fd', 260); speck(c, r, 100, H, '#67e8f9', 160)
    const bubble = (x, y, w) => { R(c, x, y, w, 10, '#e9e3ff'); R(c, x + 3, y + 10, 3, 3, '#e9e3ff'); R(c, x + 3, y + 3, w - 6, 1, '#7c6cb3'); R(c, x + 3, y + 6, w - 12, 1, '#7c6cb3') }
    const spark = (x, y, col) => { R(c, x, y - 2, 1, 5, col); R(c, x - 2, y, 5, 1, col) }
    creatures(c, r, 130, 1170, 34)
    for (let i = 0; i < 10; i++) bubble(10 + r() * 280, 130 + r() * 1050, 20 + r() * 20)
    for (let i = 0; i < 60; i++) spark(r() * WW, 120 + r() * 1100, r() > .5 ? '#a3e635' : '#facc15')
    for (let y = 1180; y < H; y += 10) for (let x = 0; x < WW; x += 10) { R(c, x, y, 10, 10, (x + y) % 20 ? '#c9b458' : '#bda94f'); R(c, x, y, 10, 1, '#a8963f') }
  },
  avatar(c, x, y, t) { // a tumbling stone head
    const w = Math.floor(t / 160) % 4; x += [0, 1, 0, -1][w]
    R(c, x - 6, y - 10, 12, 21, '#8f8a83'); R(c, x - 7, y - 7, 14, 4, '#77726b'); R(c, x - 3, y - 2, 3, 2, '#2b2723'); R(c, x + 2, y - 2, 3, 2, '#2b2723'); R(c, x - 1, y, 3, 6, '#a39e96'); R(c, x - 3, y + 7, 6, 2, '#2b2723')
  },
  ax: 160,
}

export const WORLDS = { morrillion, krillihio, skibillion }
