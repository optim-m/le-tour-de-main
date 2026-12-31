'use strict'
const key = 'fr.tourdemain.2026.',
  mainKey = key + 'registre',
  bakKey = key + 'secours',
  archiveKey = key + 'collection'
const json = (x) => JSON.stringify(x, (_, v) => (typeof v === 'bigint' ? String(v) : v))
// Accidental corruption check only. A local save is not an authentication token.
function check(text) {
  let c = 2166136261
  for (let j = 0; j < text.length; j++) c = Math.imul(c ^ text.charCodeAt(j), 16777619)
  return c >>> 0
}
function encode(s, time) {
  const data = json({ s, time })
  return json({ data, check: check(data) })
}
function decode(raw) {
  function ok(x) {
    if (!x) throw Error('Sauvegarde illisible ou incohérente.')
  }
  ok(typeof raw === 'string' && raw.length < 20000)
  const e = JSON.parse(raw)
  ok(typeof e.data === 'string' && check(e.data) === e.check)
  const { s, time } = JSON.parse(e.data)
  const range = (x, max = Number.MAX_SAFE_INTEGER, min = 0) => Number.isSafeInteger(x) && x >= min && x <= max
  const big = (x) => {
    ok(typeof x === 'string' && /^(0|[1-9][0-9]{0,59})$/.test(x))
    return BigInt(x)
  }
  ok(range(time, 8640000000000000) && s && [1, 2].includes(s.version))
  if (s.version === 1) {
    s.version = 2
    s.insure ??= false
    s.understood ??= false
    s.carry ??= zeros()
    s.trace ??= -1
    s.left ??= false
    s.back ??= false
  }
  const template = fresh()
  ok(Object.keys(s).length === Object.keys(template).length)
  for (const [k, v] of Object.entries(template)) {
    if (typeof v === 'boolean') ok(typeof s[k] === 'boolean')
    if (typeof v === 'number') ok(range(s[k], Number.MAX_SAFE_INTEGER, -1))
    if (Array.isArray(v)) ok(Array.isArray(s[k]) && s[k].length === 3)
  }
  s.total = big(s.total)
  s.gain = big(s.gain)
  s.voice = s.voice.map(big)
  ok(s.gain <= s.total && range(s.seed, 4294967295) && range(s.p, 4) && range(s.r, ranks[s.p]))
  ok(range(s.rest, 99) && range(s.dust, 499) && range(s.ink, 99999) && range(s.ending, 4) && range(s.seen, 7))
  ok(
    range(s.root, 2) &&
      range(s.tip, 2) &&
      ['last', 'trace', 'pin', 'order', 'legacy'].every((k) => range(s[k], 2, -1)),
  )
  ok(
    range(s.seconds, 10000000000) &&
      range(s.turns, 1000000000000) &&
      range(s.age, cohort(s).size - 1) &&
      range(s.batch) &&
      range(s.shared) &&
      range(s.alone),
  )
  ok(s.gear.every((x) => range(x, 6)) && s.stock.every((x) => range(x, [0, 90, 180, 120, 100][s.p])))
  ok(s.flip.every((x) => typeof x === 'boolean') && s.staff.every((x) => range(x, 3)) && sum(s.staff) === 3)
  ok(
    s.carry.every((x) => range(x, 23)) &&
      s.habit.every((x) => range(x)) &&
      s.work.every((x, i) => range(x, ready(s) ? 0 : targets(s)[i])),
  )
  ok(
    (!s.insure || s.understood) &&
      (!s.smart || s.trained) &&
      (!s.back || (double(s) && !ready(s))) &&
      (!s.auto || s.turns >= 5) &&
      (!s.p || s.auto),
  )
  ok(s.p < 3 || s.pin >= 0)
  ok(s.p < 2 === (s.legacy === -1) && (!s.ending || (s.p === 4 && ready(s))) && (!s.scar || s.secret))
  return { s, time }
}
