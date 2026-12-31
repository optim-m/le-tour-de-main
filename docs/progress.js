'use strict'
function fresh(seed = 1) {
  return {
    version: 2,
    seed,
    total: 0n,
    rest: 0,
    ink: 0,
    dust: 0,
    back: false,
    left: false,
    carry: zeros(),
    work: zeros(),
    trace: -1,
    seconds: 0,
    p: 0,
    r: 0,
    batch: 0,
    age: 0,
    gear: zeros(),
    stock: zeros(),
    flip: [false, false, false],
    staff: [1, 1, 1],
    insure: false,
    understood: false,
    pool: false,
    auto: false,
    smart: false,
    trained: false,
    pin: -1,
    order: -1,
    root: 0,
    tip: 1,
    legacy: -1,
    habit: zeros(),
    voice: [0n, 0n, 0n],
    shared: 0,
    alone: 0,
    turns: 0,
    last: -1,
    gain: 0n,
    secret: false,
    scar: false,
    seen: 0,
    ending: 0,
  }
}
function next(s) {
  if (s.p === 1) s.legacy = best(s.habit)
  s.p++
  Object.assign(s, {
    r: 0,
    batch: 0,
    age: 0,
    gear: zeros(),
    stock: [45, 45, 45],
    smart: false,
    trained: false,
    back: false,
    left: false,
    carry: zeros(),
    work: zeros(),
    trace: -1,
    ink: 0,
    dust: 0,
    flip: [false, false, false],
    pin: s.p >= 3 ? 0 : -1,
    last: -1,
    order: -1,
    seen: 0,
  })
  if (s.p === 1) s.stock = zeros()
  if (s.p === 2) s.tip = s.legacy
  if (s.insure) s.pool = cohort(s).sick === 3
}
function ending(s) {
  const v = s.voice,
    m = v.reduce((x, y) => (x > y ? x : y))
  if (s.scar && s.secret && m * 5n < (v[0] + v[1] + v[2]) * 2n) return 4
  if (s.shared > s.alone && m !== v[0]) return 3
  return m === v[1] || s.shared > s.alone ? 2 : 1
}
function act(s, action) {
  if (s.ending) return false
  const [cmd, arg] = action.split(':'),
    i = Number(arg),
    ok = tri.includes(i)
  if (cmd === 'next' && ready(s)) {
    if (s.p === 4) s.ending = ending(s)
    else next(s)
  } else if (cmd === 'look' && ok && s.turns) {
    s.seen |= 1 << i
    if (s.seen === 7) s.secret = true
    if (s.p >= 2 && i === s.legacy && s.secret) s.scar = true
  } else if (cmd === 'auto' && s.turns >= 5 && !s.auto) {
    s.auto = true
  } else if (cmd === 'turn' && ok) {
    if (!s.p) {
      if (!s.turns && i !== 0) return false
      if (!s.auto) step(s, i)
      else s.order = s.order === i ? -1 : i
    } else if (s.p >= 3) s.flip[i] = !s.flip[i]
    else return false
  } else if (!s.auto) return false
  else if (cmd === 'left' && s.back) s.left = !s.left
  else if (cmd === 'trace' && ok && !ready(s)) s.trace = s.trace === i ? -1 : i
  else if (cmd === 'pool') {
    s.pool = !s.pool
    s.insure = false
  } else if (cmd === 'insure' && (s.understood || s.ink >= 900)) {
    if (!s.understood) {
      s.ink -= 900
      s.understood = true
    }
    s.insure = !s.insure
    if (s.insure) s.pool = cohort(s).sick === 3
  } else if (cmd === 'learn' && s.trained) s.smart = !s.smart
  else if (cmd === 'learn' && s.ink >= tax(s)) {
    s.ink -= tax(s)
    s.smart = s.trained = true
    delegate(s, cohort(s))
  } else if (cmd === 'gear' && ok && cost(s, i) !== null && s.ink >= cost(s, i)) {
    s.ink -= cost(s, i)
    s.gear[i]++
  } else if (cmd === 'pin' && ok && (s.p === 0 || s.p >= 3)) s.pin = s.pin === i && !s.p ? -1 : i
  else if (
    cmd === 'staff' &&
    s.p === 1 &&
    ok &&
    s.staff[i] > 0 &&
    tri.includes(Number(action.split(':')[2]))
  ) {
    const j = Number(action.split(':')[2])
    if (i === j) return false
    s.staff[i]--
    s.staff[j]++
    s.smart = false
  } else if (cmd === 'root' && ok && s.p === 2) {
    s.root = i
    s.smart = false
  } else if (cmd === 'tip' && ok && s.p === 2) s.tip = i
  else return false
  return true
}
