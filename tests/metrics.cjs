const fs = require('node:fs'),
  assert = require('node:assert/strict')
const { play, manage, E } = require('./play.cjs')
const { step, act, cohort, forecast, tri, targets, missing, cost, rank, ready, proof, route } = E
const sum = (a) => a.reduce((x, y) => x + y, 0)
const q = (xs, f) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.ceil(xs.length * f) - 1] : null)
const gaps = (xs) => xs.slice(1).map((t, i) => t - xs[i])
const intervals = (xs) => {
  let ds = gaps(xs)
  return [q(ds, 0.5), q(ds, 0.9), q(ds, 1)]
}
// Fixed criterion before comparison: +5% in accepted traits, capped at the
// current edition, or at least 5% less time to finish that same edition.
function compare(s) {
  const totals = []
  for (const mode of ['normal', 'fixe', 'naif']) {
    const x = structuredClone(s)
    let t = 0
    while (t < 300 && x.r === s.r && s.back === x.back) {
      if (!x.age || t % (mode === 'naif' ? 5 : 10) === 0) manage(x, mode, (a) => act(x, a))
      step(x)
      t++
    }
    const done = x.r !== s.r || s.back !== x.back
    totals.push({ t, score: sum(missing(s)) - (done ? 0 : sum(missing(x))), done })
  }
  const raw = totals.map((x) => x.score / x.t)
  return { p: s.p, r: s.r, totals, relative: raw.slice(1).map((v) => raw[0] / v) }
}
function audit(seed, mode, absent) {
  const offers = [],
    clones = [],
    timeline = [],
    opens = new Map()
  let dead = 0,
    streak = 0,
    previous = '',
    maxDead = 0
  const gapsWithoutChoice = []
  function watch(s, t) {
    const w = cohort(s),
      f = forecast(s, w),
      g = missing(s)
    const risk = forecast({ ...s, pool: !s.pool }, w)
    // Two affordable directions toward unmet targets, or an immediate trade
    // between useful progress and holding ink. No assumption of a click.
    const baseline = proof({ ...s, trace: -1 }, f)
    const trade = tri.some((i) => {
      if (!g[i]) return false
      const alloc = proof({ ...s, trace: i }, f)
      return alloc.debit > 0 && Math.min(alloc.credit[i], g[i]) > Math.min(baseline.credit[i], g[i])
    })
    const alternative =
      trade ||
      tri.some((i) => cost(s, i) && s.ink >= cost(s, i)) ||
      (!s.p && tri.some((i) => E.bid(s, w, i) > 0 && i !== f.pick && g[route(s, i)] > 0)) ||
      (s.p === 1 && s.staff.some((v, i) => v && s.stock[i] < 90) && f.flow.some((x) => x > 0)) ||
      (s.p === 2 && tri.some((i) => g[route(s, i)] && i !== s.tip)) ||
      (s.p >= 3 && tri.some((i) => g[route(s, i)] && i !== s.pin && f.out[i] > 0))

    const valid = f.raw !== risk.raw || f.out.some((x, i) => x !== risk.out[i])
    if (!alternative) {
      gapsWithoutChoice.push(t)
      dead++
      maxDead = Math.max(maxDead, ++streak)
    } else streak = 0
    const state = [
      s.p,
      s.r,
      s.back,
      s.batch,
      g.map((x) => Number(x > 0)).join(''),
      s.stock.map((x) => Math.floor(x / 30)).join(''),
    ].join('/')
    if (state !== previous) timeline.push([t, state, s.ink, f.raw, s.pool, ...g, ...s.stock])
    previous = state
    const active = new Set()
    function offer(type, id) {
      const key = s.p + '-' + type + '-' + id
      active.add(key)
      if (!opens.has(key)) {
        const o = { t, p: s.p, type, id, end: null }
        opens.set(key, o)
        offers.push(o)
      }
    }
    // One new dossier per cohort, conditional on a material output difference.
    if (valid) offer('lot', s.batch)
    for (const i of tri) {
      if (cost(s, i) && s.ink >= cost(s, i)) offer('achat', i + '-' + s.gear[i])
      if (!g[i]) offer('saturation', s.r + '-' + s.back + '-' + i)
    }
    if (!s.trained && s.ink >= E.tax(s)) offer('délégation', 0)
    if (s.back) offer('orientation', s.r)
    for (const [key, o] of opens)
      if (!active.has(key)) {
        o.end = t
        opens.delete(key)
      }
    if (mode === 'normal' && s.understood && !clones.some((z) => z.understood))
      clones.push(structuredClone(s))
    if (mode === 'normal' && s.trained && !clones.some((z) => z.trained && z.p === s.p))
      clones.push(structuredClone(s))
    if (
      !s.age &&
      mode === 'normal' &&
      (s.batch === 0 ||
        s.batch === 2 ||
        (s.r >= rank[s.p] / 2 && !clones.some((z) => z.p === s.p && z.r >= rank[s.p] / 2)))
    )
      clones.push(structuredClone(s))
  }
  const a = play(mode, seed, watch, absent),
    { logs, t, times } = a
  for (const x of opens.values()) x.end = t
  // Group a burst of operations under one intent. Purchases, allocation,
  // underwriting and tracing are different levers. No-op and production excluded.
  const management = logs.filter((l) => !l.prod && !/^(next|look)/.test(l.a))
  const decisions = [],
    seen = new Set()
  for (const l of management) {
    const family = l.a.split(':')[0].replace(/^(root|tip|turn|pin|staff)$/, 'répartition')
    const k = [l.t, l.p, family].join('/')
    if (!seen.has(k)) {
      seen.add(k)
      decisions.push(l.t)
    }
  }
  const raw = management.map((x) => x.t)
  const prod = logs.filter((l) => l.prod).map((x) => x.t)
  function stats(from, to) {
    const within = (x) => x >= from && x < to
    const d = decisions.filter(within),
      r = raw.filter(within),
      o = offers.filter((x) => within(x.t)).map((x) => x.t)
    return {
      from,
      to,
      production: prod.filter(within).length,
      management: r.length,
      navigation: 0,
      grouped: d.length,
      offers: o.length,
      commandsPerMinute: (r.length * 60) / (to - from),
      groupedPerMinute: (d.length * 60) / (to - from),
      noChoice: gapsWithoutChoice.filter(within).length,
      rawGaps: intervals(r),
      groupedGaps: intervals(d),
      maxSilence: Math.max(...gaps([from, ...d, to])),
      maxOfferGap: Math.max(...gaps([from, ...o, to])),
    }
  }
  const windows = []
  let lo = 0,
    hi = 0
  for (let from = 10; from + 300 <= t; from++) {
    while (lo < offers.length && offers[lo].t < from) lo++
    while (hi < offers.length && offers[hi].t < from + 300) hi++
    windows.push(hi - lo)
  }
  const byWindow = []
  for (let j = 0; j < t; j += 300) byWindow.push(stats(j, Math.min(j + 300, t)))
  const phases = times.map((dt, i) => stats(sum(times.slice(0, i)), sum(times.slice(0, i)) + dt))
  const report = {
    gapsWithoutChoice,
    mode,
    seed,
    t,
    offline: a.offline,
    times,
    phases,
    byWindow,
    overview: stats(0, t),
    first: [stats(0, 600), stats(600, 1200), stats(1200, 1800), stats(0, 1800)],
    minWindow: Math.min(...windows),
    low: windows.filter((n) => n < 3).length,
    dead,
    maxDead,
    comparisons: clones.map(compare),
  }
  if (process.env.REPORT) {
    fs.mkdirSync(process.env.REPORT, { recursive: true })
    const base = process.env.REPORT + '/' + mode + '-' + seed + (absent ? '-absent' : '')
    fs.writeFileSync(base + '.json', JSON.stringify({ report, offers, timeline, logs, windows }))
  }
  if (!absent && mode === 'normal') {
    assert(maxDead <= 90)
    assert(t >= 18000 && t <= 36000)
    assert(report.minWindow >= 3 && report.overview.maxOfferGap <= 90)
    for (const phase of phases) assert(phase.offers * 60 >= phase.to - phase.from)
  }
  if (!absent && ['rapide', 'sprint'].includes(mode)) assert(t >= 10800)
  console.log(mode, seed, t, a.offline, report.minWindow, report.overview.maxOfferGap, report.maxDead)
  return report
}
const runs = []
for (const seed of [361, 7281, 93031]) {
  for (const mode of ['normal', 'rapide', 'sprint', 'naif', 'curieux', 'auto'])
    runs.push(audit(seed, mode, false))
  runs.push(audit(seed, 'normal', true))
}
const r = runs[0]
console.log(JSON.stringify({ phases: r.phases, first: r.first, overall: r.overview }))
for (const p of [0, 1, 2, 3, 4]) {
  const rows = runs
    .filter((x) => !x.offline)
    .flatMap((x) => x.comparisons)
    .filter((x) => x.p === p)
  for (const late of [false, true]) {
    const tests = rows.filter((x) => late === x.r >= rank[p] / 2)
    console.log(
      p,
      late,
      tests.map((x) => x.relative.map((v) => v.toFixed(2))),
    )
  }
}
