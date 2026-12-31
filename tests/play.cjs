const { engine } = require('../build.cjs')
const E = engine(),
  {
    fresh,
    act,
    step,
    advance,
    cohort,
    forecast,
    cost,
    goal,
    ready,
    scale,
    tax,
    tri,
    ends,
    risk,
    bid,
    rank,
    merit,
    best,
  } = E
const sum = (a) => a.reduce((x, y) => x + y, 0)
function manage(s, mode, doIt) {
  const w = cohort(s),
    fast = ['rapide', 'sprint'].includes(mode),
    auto = mode === 'auto',
    naive = mode === 'naif'
  if (mode === 'fixe') return
  if (
    !s.trained &&
    (auto || naive || mode === 'curieux' || (!s.p && s.gear.every((x) => x >= 1))) &&
    s.ink >= tax(s)
  )
    doIt('learn')
  let options = tri.filter((i) => cost(s, i) !== null)
  if (options.length) {
    const price = (i) => cost(s, i)
    const score = (i) => (fast ? (s.p === 2 ? w.b[i] : w.a[i] + w.b[i]) + 16 : 1) / price(i)
    const i = options.sort((a, b) => score(b) - score(a))[0]
    if (s.ink >= price(i)) doIt('gear:' + i)
  }
  if (
    !s.understood &&
    s.ink >= 900 &&
    (auto || naive || mode === 'curieux' || (mode === 'normal' && !s.p && s.r >= 4))
  )
    doIt('insure')
  if (naive || mode === 'isole') return
  if (s.pool !== (w.sick === 3) && (!auto || (s.age === 0 && s.batch % 3 === 0))) doIt('pool')
  if (auto) return
  const need = E.missing(s),
    max = Math.max(...need),
    g = E.targets(s)
  if (s.back && fast && s.age === 0) {
    const orientation = [false, true].map((left) =>
      sum(tri.map((i) => (w.a[i] + w.b[i]) * need[E.route({ ...s, left }, i)])),
    )
    if (Boolean(best(orientation)) !== s.left) doIt('left')
  }
  const base = need.map((v, i) => (!v ? 0 : fast ? 0.25 + v / max : 0.6 + (0.6 * v) / g[i]))
  const weight = tri.map((i) => base[E.route(s, i)])
  const worth = (f) => sum(f.out.map((x, i) => x * weight[i])) + f.raw / 9
  const trace = need.filter((x) => x > 0).length <= (fast ? 2 : 1) && s.ink > 200 ? best(need) : -1
  if (trace !== s.trace) doIt('trace:' + (trace < 0 ? s.trace : trace))
  if (!s.p) {
    const j = best(tri.map((i) => (bid(s, w, i) + bid(s, w, i, true)) * (weight[i] + 0.12)))
    if (s.pin !== j) doIt('pin:' + j)

    if (mode === 'sprint' && s.order < 0) {
      const i = best(tri.map((i) => bid(s, w, i) * (weight[i] + 0.12)))
      if (
        i !== forecast(s).pick &&
        bid(s, w, i) * (weight[i] + 0.12) > bid(s, w, forecast(s).pick) * (weight[forecast(s).pick] + 0.12)
      )
        doIt('turn:' + i)
    }
  }
  if (s.p === 1) {
    const priority = (i) => s.stock[i] + (Math.ceil(w.b[i] / 4) - s.staff[i] * 3) * 8
    const i = best(tri.map((i) => (s.staff[i] ? -priority(i) : -10000))),
      j = best(tri.map(priority))
    if (i !== j && priority(j) > priority(i) + 32 && priority(j) > 6) doIt('staff:' + i + ':' + j)
  }
  if (s.p === 2) {
    let top = -1,
      pair
    for (const root of tri)
      for (const tip of tri) {
        const f = forecast({ ...s, root, tip }, w)
        const z =
          worth(f) + (f.stock[0] - s.stock[0]) * (s.stock[0] < 35 ? 430 : fast && s.stock[0] < 95 ? 130 : 25)
        if (z > top) {
          top = z
          pair = [root, tip]
        }
      }
    if (s.root !== pair[0]) doIt('root:' + pair[0])
    if (s.tip !== pair[1]) doIt('tip:' + pair[1])
  }
  if (s.p >= 3) {
    let top = -1,
      state
    for (const pin of tri)
      for (let k = 0; k < 8; k++) {
        let flip = tri.map((i) => !!(k & (1 << i)))
        if (!fast && s.p === 4 && k !== 0 && k !== 7) continue
        const f = forecast({ ...s, flip, pin }, w)
        const value =
          worth(f) +
          (s.p === 4 ? sum(f.stock.map((x) => Math.min(x, 35))) * 35 : 0) -
          (Number(s.pin !== pin) + sum(flip.map((x, i) => Number(x !== s.flip[i])))) * (fast ? 90 : 320)
        if (value > top) {
          top = value
          state = { flip, pin }
        }
      }
    for (const i of tri) if (s.flip[i] !== state.flip[i]) doIt('turn:' + i)
    if (s.pin !== state.pin) doIt('pin:' + state.pin)
  }
}
function play(mode = 'normal', seed = 361, record = () => {}, absent = false) {
  const s = fresh(seed),
    times = [],
    logs = [],
    pauses = [],
    snap = []
  let t = 0,
    start = 0,
    lastBatch = -1,
    offline = 0
  function doIt(a) {
    const p = s.p
    if (act(s, a)) logs.push({ t, p, a, prod: a.startsWith('turn') && !s.auto })
  }
  for (const i of [0, 1, 2, 0, 1]) {
    doIt('turn:' + i)
    t += 2
  }
  doIt('auto')
  while (!s.ending && t < 300000) {
    if (ready(s)) {
      times.push(t - start)
      start = t
      doIt('next')
      lastBatch = -1
      if (s.ending) break
    }
    if (mode === 'curieux' && s.batch === 1 && !s.seen) for (const i of tri) doIt('look:' + i)
    if (lastBatch !== s.batch) {
      lastBatch = s.batch
      if (!s.batch || (s.r >= rank[s.p] / 2 && !snap.some((x) => x.p === s.p && x.r)))
        snap.push(structuredClone(s))
    }
    record(s, t)
    const freq = { normal: 10, rapide: 3, sprint: 1, auto: 12, curieux: 15, naif: 5, isole: 10 }[mode]
    if (!s.age || t % freq === 0) manage(s, mode, doIt)
    if (absent && s.r > 1 && pauses.length === s.p) {
      advance(s, 3600)
      offline += 3600
      pauses.push(t)
    } else step(s)
    t++
  }
  if (!s.ending) throw Error('bloqué')
  return { mode, seed, times, t, logs, snap, offline, s }
}
module.exports = { play, manage, E }
if (require.main === module)
  for (const m of ['normal', 'rapide', 'sprint', 'auto', 'curieux', 'naif']) {
    const { times, t, logs, s } = play(m)
    console.log(m, t, t / 3600, times, logs.length, s.ending, s.total)
  }
