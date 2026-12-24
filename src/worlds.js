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

// ---------------- KRILLIHIO: drill under an Ohio farm ----------------
const krillihio = {
  dir: 'down', height: 1300, base: 112,
  paint(c) {
    const r = rng(3), H = this.height
    grad(c, 0, 100, ['#5fa8e0', '#8cc8ee', '#cde8f5'])
    R(c, 262, 14, 16, 16, '#ffe07a'); R(c, 264, 12, 12, 2, '#ffe07a'); R(c, 264, 30, 12, 2, '#ffe07a'); R(c, 260, 16, 2, 12, '#ffe07a'); R(c, 278, 16, 2, 12, '#ffe07a')
    cloud(c, 24, 12); cloud(c, 150, 26, .9); cloud(c, 205, 6, .7)
    for (let x = 0; x < WW; x++) { const h = 8 + Math.sin(x / 30) * 4 + Math.sin(x / 11) * 2; R(c, x, 88 - h, 1, h + 4, '#7fb069') }
    R(c, 34, 62, 34, 28, '#b3261e'); for (let i = 0; i < 9; i++) R(c, 32 + i * 2, 62 - i * 2, 38 - i * 4, 2, '#8f1d17'); R(c, 45, 74, 12, 16, '#f3ead8'); R(c, 47, 76, 8, 14, '#6b1a14'); R(c, 40, 68, 6, 5, '#f3ead8'); R(c, 56, 68, 6, 5, '#f3ead8')
    R(c, 232, 44, 28, 14, '#c7cdd3'); R(c, 234, 42, 24, 2, '#aab2ba'); [236, 246, 256].forEach(x => R(c, x, 58, 2, 32, '#8a939c'))
    const O = [[0,0,3,1],[0,1,1,3],[2,1,1,3],[0,4,3,1]]; const letters = { O, H: [[0,0,1,5],[2,0,1,5],[1,2,1,1]], I: [[0,0,1,5]] }
    let lx = 237; for (const ch of 'OHIO') { (letters[ch] || O).forEach(([a, b, w, h]) => R(c, lx + a, 48 + b, w, h, '#1f3a93')); lx += ch === 'I' ? 3 : 5 }
    for (let y = 92; y < 110; y += 3) for (let x = 0; x < WW; x += 4) { R(c, x + (y % 2) * 2, y, 2, 3, '#4d8b2f'); if (r() > .7) R(c, x + 1, y - 1, 1, 2, '#f2c94c') }
    const layers = [['#6b4a2b', '#7d5836', 110], ['#a0673f', '#b57a4d', 130], ['#d8b07a', '#e4c08c', 130], ['#7b8794', '#8e99a5', 140], ['#c9c2b0', '#d7d0bf', 140], ['#3f4650', '#4b535e', 150], ['#dfe6ea', '#ffffff', 140], ['#2c5d84', '#3a6f99', 150], ['#7a1020', '#a3162b', 220]]
    let y = 110
    layers.forEach(([a, b, h]) => { R(c, 0, y, WW, h, a); for (let k = 0; k < h * 1.5; k++) R(c, r() * WW, y + r() * h, 2, 1, b); R(c, 0, y, WW, 1, 'rgba(0,0,0,.25)'); y += h })
    for (let k = 0; k < 4; k++) { const fx = 30 + r() * 240, fy = 380 + r() * 100; R(c, fx, fy, 10, 4, '#efe6d2'); R(c, fx + 2, fy - 1, 6, 1, '#efe6d2'); for (let s = 0; s < 4; s++) R(c, fx + 1 + s * 2, fy + 1, 1, 2, '#b9ac8f') }
    for (let x = 10; x < WW; x += 7) { R(c, x, 790, 4, 6 + (x % 5) * 3, '#262c33'); R(c, x + 3, 930 - (x % 4) * 4, 3, 6 + (x % 4) * 4, '#262c33') }
    for (let k = 0; k < 40; k++) { const x = r() * WW, yy = 942 + r() * 120; R(c, x, yy, 3, 6, '#b8f0ff'); R(c, x + 1, yy - 2, 1, 2, '#ffffff') }
    for (let k = 0; k < 14; k++) { const x = r() * 290, yy = 1090 + r() * 120; R(c, x, yy, 6, 3, '#9fd8e8'); R(c, x + 6, yy - 1, 2, 5, '#9fd8e8'); R(c, x + 1, yy, 1, 1, '#1b2d40') }
    for (let k = 0; k < 120; k++) R(c, r() * WW, 1230 + r() * 70, 2, 2, r() > .5 ? '#ffb347' : '#ff6a3d')
  },
  avatar(c, x, y, t) { // a drill bit spinning
    const s = Math.floor(t / 70) % 2
    R(c, x - 2, 0, 4, y - 6, '#5d5d66'); R(c, x - 7, y - 12, 14, 7, '#f2c94c'); R(c, x - 7, y - 12, 14, 2, '#ffe27a')
    R(c, x - 6, y - 5, 12, 3, s ? '#cfd5db' : '#aab2ba'); R(c, x - 4, y - 2, 8, 3, s ? '#aab2ba' : '#cfd5db'); R(c, x - 2, y + 1, 4, 3, '#8a939c'); R(c, x - 1, y + 4, 2, 2, '#6d757e')
  },
  ax: 160, rope: true,
}

// ---------------- SKIBILLION: fall down the brainrot rabbit hole ----------------
const skibillion = {
  dir: 'down', height: 1320, base: 120,
  paint(c) {
    const r = rng(11), H = this.height
    // top: a giant phone screen you fall out of
    grad(c, 0, H, ['#1a1033', '#24124a', '#2f1257', '#3b1467', '#1f0f3d', '#12081f', '#0b0612', '#2a2a08', '#3d3a0c'])
    R(c, 90, 0, 140, 100, '#0d0b18'); R(c, 96, 0, 128, 92, '#22d3ee'); R(c, 102, 8, 60, 6, '#ffffff'); R(c, 102, 20, 116, 40, '#f472b6'); R(c, 102, 66, 80, 4, '#ffffff'); R(c, 102, 74, 50, 4, '#ffffff'); R(c, 150, 94, 20, 2, '#444')
    speck(c, r, 100, H, '#c4b5fd', 260); speck(c, r, 100, H, '#67e8f9', 160)
    const head = (x, y, s = 1) => { R(c, x, y, 8 * s, 14 * s, '#8f8a83'); R(c, x - s, y + 2 * s, 10 * s, 3 * s, '#77726b'); R(c, x + 2 * s, y + 5 * s, 2 * s, s, '#2b2723'); R(c, x + 5 * s, y + 5 * s, 2 * s, s, '#2b2723'); R(c, x + 3 * s, y + 6 * s, 2 * s, 4 * s, '#a39e96'); R(c, x + 2 * s, y + 11 * s, 4 * s, s, '#2b2723') }
    const phone = (x, y) => { R(c, x, y, 12, 20, '#1e1b2e'); R(c, x + 1, y + 2, 10, 15, '#22d3ee'); R(c, x + 2, y + 4, 6, 2, '#fff'); R(c, x + 2, y + 8, 8, 6, '#f472b6') }
    const bubble = (x, y, w) => { R(c, x, y, w, 10, '#e9e3ff'); R(c, x + 3, y + 10, 3, 3, '#e9e3ff'); R(c, x + 3, y + 3, w - 6, 1, '#7c6cb3'); R(c, x + 3, y + 6, w - 12, 1, '#7c6cb3') }
    const spark = (x, y, col) => { R(c, x, y - 2, 1, 5, col); R(c, x - 2, y, 5, 1, col) }
    for (let i = 0; i < 26; i++) { const x = 10 + r() * 290, y = 130 + r() * 1100, k = r(); if (x > 130 && x < 190) continue; if (k < .3) head(x, y, r() > .7 ? 2 : 1); else if (k < .55) phone(x, y); else if (k < .8) bubble(x, y, 20 + r() * 20); else spark(x, y, '#facc15') }
    for (let i = 0; i < 60; i++) spark(r() * WW, 120 + r() * 1100, r() > .5 ? '#a3e635' : '#facc15')
    // the backrooms at the bottom: yellow wallpaper grid
    for (let y = 1180; y < H; y += 10) for (let x = 0; x < WW; x += 10) { R(c, x, y, 10, 10, (x + y) % 20 ? '#c9b458' : '#bda94f'); R(c, x, y, 10, 1, '#a8963f') }
  },
  avatar(c, x, y, t) { // a tumbling stone head
    const s = 1.5, w = Math.floor(t / 160) % 4; const dx = [0, 1, 0, -1][w]; x += dx
    R(c, x - 6, y - 10, 12, 21, '#8f8a83'); R(c, x - 7, y - 7, 14, 4, '#77726b'); R(c, x - 3, y - 2, 3, 2, '#2b2723'); R(c, x + 2, y - 2, 3, 2, '#2b2723'); R(c, x - 1, y, 3, 6, '#a39e96'); R(c, x - 3, y + 7, 6, 2, '#2b2723')
  },
  ax: 160,
}

export const WORLDS = { morrillion, krillihio, skibillion }
