// Sanity checks for the prompt bank: node scripts/check.mjs
import CONFIG from '../src/config.js'
import { judge, normalize, dailyPrompts, todayKey, puzzleNumber } from '../src/engine.js'
let bad = 0; const ids = new Set()
for (const p of CONFIG.prompts) {
  if (ids.has(p.id)) { console.log('duplicate id', p.id); bad++ } ids.add(p.id)
  const seen = new Map()
  for (const t of [1, 2, 3, 4]) for (const e of p.tiers[t] || []) for (const n of e.split('|')) {
    const canon = e.split('|')[0], k = normalize(n)
    if (seen.has(k) && seen.get(k) !== canon) { console.log(`[${p.id}] "${n}" under two answers`); bad++ }
    seen.set(k, canon)
    const v = judge(p, n); if (v.tier !== t) { console.log(`[${p.id}] "${n}" judged tier ${v.tier}, expected ${t}`); bad++ }
  }
  if (judge(p, 'zzqx nonsense').tier !== 0) { console.log('nonsense accepted', p.id); bad++ }
}
if (CONFIG.tiers.length !== 6 || CONFIG.tierEmoji.length !== 6) { console.log('need 6 tiers'); bad++ }
console.log(`${CONFIG.name}: ${CONFIG.prompts.length} prompts, ${CONFIG.prompts.reduce((s, p) => s + [1, 2, 3, 4].reduce((a, t) => a + (p.tiers[t] || []).length, 0), 0)} answers · today #${puzzleNumber()} ${dailyPrompts().map(p => p.id).join(', ')}`)
if (bad) { console.log(bad, 'problems'); process.exit(1) } else console.log('all checks passed')
