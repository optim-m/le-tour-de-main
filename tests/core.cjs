const assert = require('node:assert/strict')
const fs = require('node:fs'),
  vm = require('node:vm')
const { E, play } = require('./play.cjs')
const { fresh, act, step, advance, tri, forecast, bid, cohort, best, ready } = E
const { decode, encode } = vm.runInThisContext(
  '(()=>{' +
    ['rules', 'progress', 'sim', 'save'].map((x) => fs.readFileSync('docs/' + x + '.js', 'utf8')).join('\n') +
    ';return {decode,encode}})()',
)
function copy(s) {
  return decode(encode(s, 100)).s
}
const states = play().snap
for (const x of states) {
  const s = copy(x),
    a = copy(x),
    b = copy(x)
  for (let i = 0; i < 7200; i++) step(s)
  advance(a, 730)
  advance(a, 6470)
  advance(b, 7200)
  assert.deepEqual(s, a)
  assert.deepEqual(a, b)
  assert.deepEqual(s, copy(s))
  const c = copy(s)
  for (let i = 0; i < 85000; i++) step(c)
  advance(s, 85000)
  assert.deepEqual(c, s)
  const d = copy(s)
  advance(d, 31536000)
  assert(ready(d) && !d.ending && d.total > s.total)
  assert.deepEqual(d, copy(d))
}
const v1 = { ...fresh(), version: 1 }
delete v1.carry
delete v1.left
delete v1.trace
delete v1.back
assert.deepEqual(copy(v1), fresh())
for (const bad of [
  null,
  '',
  '{',
  encode(fresh(), 100).replace('seed', 'Seed'),
  ...[
    { version: 4 },
    { age: 500 },
    { p: -1 },
    { stock: [-1, 2, 3] },
    { ink: -100 },
    { total: '1e10' },
    { total: 22.3 },
    { rest: 100 },
    { staff: [3, 3, 3] },
    { gear: [7, 7, 7] },
    { legacy: 2 },
    { smart: true },
    { work: [-1, 0, 0] },
  ].map((d) => encode({ ...fresh(), ...d }, 100)),
])
  assert.throws(() => decode(bad))
for (const n of [999n, 9007199254740992n, 123456789012345678901234567890123456n]) {
  const s = fresh()
  s.total = n
  E.account(s, 100, 1n)
  assert.equal(s.total, n + 1n)
  const f = copy(s)
  f.turns = 5
  f.auto = true
  f.ink = 50
  assert(act(f, 'gear:0'))
  assert.equal(f.ink, 10)
  assert.equal(f.total, n + 1n)
  assert(!act(f, 'gear:0'))
  const h = copy(f)
  advance(h, 1)
  step(f)
  assert.deepEqual(h, f)
  assert.equal(f.total, n + 1n + f.gain)
}
// Two actual first-minute states with identical endowments, different orientations.
const twins = new Map()
let pair
for (let n = 0; n < 729; n++) {
  const s = fresh()
  act(s, 'turn:0')
  for (let j = 0; j < 6; j++) act(s, 'turn:' + (Math.floor(n / 3 ** j) % 3))
  const rewards = tri.map((i) => bid(s, cohort(s), i))
  const twin = twins.get(s.total)
  if (twin && best(twin) !== best(rewards)) {
    pair = [s.total, twin, rewards]
    break
  }
  twins.set(s.total, rewards)
}
assert(pair)
console.log('Deux états', pair)
const outcomes = new Set()
for (const m of ['normal', 'curieux', 'naif', 'rapide', 'isole']) {
  const { s } = play(m)
  assert.deepEqual(copy(s), s)
  outcomes.add(s.ending)
  const old = copy(s)
  advance(s, 222)
  assert.deepEqual(old, s)
}
assert.equal(outcomes.size, 4)
console.log('OK · sauvegardes, temps, économie, choix, fins')
