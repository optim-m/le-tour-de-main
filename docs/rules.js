'use strict'
// Local production is in hundredths. The cumulative register never uses floating point.
const sum = (a) => a.reduce((x, y) => x + y, 0),
  tri = [0, 1, 2],
  zeros = () => [0, 0, 0]
const best = (a) => a.indexOf(Math.max(...a))
const verbs = ['Greffer', 'Bouturer', 'Marcotter'],
  species = ['Poirier', 'Figuier', 'Noisetier'],
  actors = ['La classe', 'Le verger', 'Glose']
const ranks = [12, 19, 21, 23, 23]
const quota = [5900, 7200, 11700, 13000, 13800]
const goal = (s) =>
  s.p === 0 && s.r === 0 ? 800 : Math.floor((quota[s.p] * (60 + Math.floor((80 * s.r) / ranks[s.p]))) / 100)
const offset = (s) => sum(ranks.slice(0, s.p)) + s.r
const scale = (s) => 1n << BigInt(offset(s))
const ready = (s) => s.r === ranks[s.p]
const names = (s) =>
  [verbs, ['Clos', 'Combe', 'Plaine'], species, species, ['Enseigner', 'Cultiver', 'Écrire']][s.p]
const tax = (s) => [220, 720, 900, 950, 980][s.p]
const cost = (s, i) => [40, 125, 360, 850, 1750, 3200][s.gear[i]] ?? null
const danger = (w, i) => w.sick === i
const risk = (s, w, i) => (!s.pool ? (danger(w, i) ? 85 : 100) : w.sick === 3 ? 137 : danger(w, i) ? 40 : 70)
// A deterministic sequence of cohorts, unrelated to the wall clock.
function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
function cohort(s, delta = 0) {
  const k = s.batch + delta
  const rand = (j) => mix(s.seed + 113 * (k % 72) + 7 * j + s.p * 23456)
  const a = tri.map((i) => 3 + (rand(i) % 8)),
    b = tri.map((i) => 3 + (rand(i + 3) % 8))
  if (!s.p && !k) return { a: [3, 8, 4], b: [6, 2, 7], sick: 3, size: 28 }
  // One group has a specialisation. It may differ on the two sides.
  a[rand(9) % 3] += 6
  b[rand(10) % 3] += 6
  return { a, b, sick: rand(8) % 7 < 4 ? 3 : rand(11) % 3, size: 30 + (rand(7) % 27) }
}
function ends(i, rev) {
  return rev ? [(i + 1) % 3, i] : [i, (i + 1) % 3]
}
function merit(s, i) {
  return 100 + 20 * s.gear[i] + (s.p >= 2 && s.legacy === i ? 25 : 0)
}
function value(s, w, i, raw) {
  return Math.floor((raw * merit(s, i) * (s.auto || s.p ? risk(s, w, i) : 100)) / 100)
}
function bid(s, w, i, other = false) {
  return value(s, w, i, (s.flip[i] !== other ? w.a : w.b)[i] * 2)
}
function choose(s, w) {
  if (s.order >= 0) return s.order
  if (!s.p) {
    if (s.pin >= 0) return s.pin
    return best(tri.map((i) => bid(s, w, i) + (s.smart ? bid(s, w, i, true) : 0)))
  }
  return 0
}
// Forecast a single harvest without mutating state. Flows are simultaneously settled.
function forecast(s, w = cohort(s), manual = -1) {
  let out = zeros(),
    stock = s.stock.slice(),
    used = zeros(),
    pick = -1,
    flow = zeros()
  switch (s.p) {
    case 0:
      pick = manual >= 0 ? manual : choose(s, w)
      out[pick] = bid(s, w, pick)
      break
    case 1: {
      // Shared proof desks make faster copies, but share the worst backlog.
      const worst = Math.max(...stock)
      for (const i of tri) {
        flow[i] = Math.ceil(w.b[i] / 4) - s.staff[i] * 3
        const debt = s.pool ? worst : stock[i]
        out[i] = Math.floor((value(s, w, i, w.a[i] + 2) * (120 - debt)) / 120)
        stock[i] = Math.min(90, Math.max(0, stock[i] + flow[i]))
      }
      break
    }
    case 2: {
      const i = s.root,
        j = s.tip
      flow[0] = w.a[i] + (i === s.legacy ? 2 : 0)
      const need = 4 + Math.floor(w.b[j] / 2)
      used[0] = Math.min(need, stock[0] + flow[0])
      stock[0] = Math.min(180, stock[0] + flow[0] - used[0])
      out[j] = Math.floor(
        (value(s, w, j, (w.b[j] + 3) * (i === j ? 2 : 3)) * (need + 3 * used[0])) / (4 * need),
      )
      break
    }
    case 3: {
      // Two flowers may compete for the same receptor. Surplus pollen stays at source.
      let room = w.b.map((x) => x + 2)
      for (const i of tri) {
        const j = (i + 1 + Number(s.flip[i])) % 3
        flow[i] = w.a[i]
        used[i] = Math.min(stock[i] + flow[i], room[j], s.pin === i ? 16 : 8)
        room[j] -= used[i]
        stock[i] = Math.min(120, stock[i] + flow[i] - used[i])
        out[i] = value(s, w, i, used[i] * (s.pin === i ? 3 : 1))
      }
      break
    }
    case 4: {
      const left = stock.map((x, i) => x + w.a[i])
      for (const i of tri) {
        const [u, v] = ends(i, s.flip[i])
        const units = Math.min(left[u], w.b[i] + (s.pin === i ? 5 : 0))
        left[u] -= units
        used[u] += units
        flow[v] += Math.floor((units * 2) / 3)
        out[i] = value(s, w, i, units * (s.pin === i ? 2 : 1))
      }
      stock = left.map((x, i) => Math.min(100, x + flow[i]))
      flow = flow.map((x, i) => x + w.a[i])
      break
    }
  }
  return { out, raw: sum(out), stock, used, flow, pick }
}
function delegate(s, w) {
  if (!s.smart) return
  if (s.p === 1) {
    s.staff = [1, 1, 1]
    const i = best(s.stock)
    const j = best(s.stock.map((x, k) => (k === i ? -999 : -x)))
    if (s.stock[i] > s.stock[j] + 15) {
      s.staff[i]++
      s.staff[j]--
    }
  }
  if (s.p === 2) {
    s.root = best(w.a.map((x, i) => x + (i === s.legacy ? 2 : 0)))
    if (!ready(s)) s.tip = best(tri.map((i) => missing(s)[route(s, i)]))
  }
  if (s.p === 3) s.flip = tri.map((i) => w.b[(i + 2) % 3] > w.b[(i + 1) % 3])
  if (s.p === 4) s.flip = tri.map((i) => s.stock[i] < s.stock[(i + 1) % 3])
}
// Each new edition has a different specification. A quarter of each contribution
// serves as common background. A paid tracing plate can redirect half the rest.
function targets(s) {
  const weights = [
    [4, 3, 3],
    [6, 2, 2],
    [1, 4, 5],
    [2, 7, 1],
    [5, 4, 1],
  ][s.r % 5]
  return tri.map((i) => goal(s) * 10 * weights[(i + s.r + s.p + Number(s.back)) % 3])
}
function missing(s) {
  const g = targets(s)
  return tri.map((i) => (ready(s) ? 0 : Math.max(0, g[i] - s.work[i])))
}
function double(s) {
  return s.r >= Math.floor((ranks[s.p] * 2) / 5)
}
function route(s, i) {
  return s.back ? (i + (s.left ? 2 : 1)) % 3 : i
}
function proof(s, f) {
  const debit = Math.ceil(f.raw / 300)
  const trace = s.trace >= 0 && s.ink >= debit && !ready(s)
  const src = zeros()
  for (const i of tri) src[route(s, i)] = f.out[i]
  const parts = src.map((x, i) => f.raw * 2 + x * 18 + s.carry[i])
  if (trace) parts[s.trace] += src[s.trace] * 6
  if (trace)
    for (const i of tri)
      if (i !== s.trace) {
        const n = src[i] * 9
        parts[s.trace] += n
        parts[i] -= n
      }
  return {
    credit: parts.map((x) => Math.floor(x / 24)),
    carry: parts.map((x) => x % 24),
    debit: trace ? debit : 0,
    fee: debit,
  }
}
