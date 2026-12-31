'use strict'
function account(s, raw, mult) {
  const amount = BigInt(raw) * BigInt(mult) + BigInt(s.rest)
  s.gain = amount / 100n
  s.total += s.gain
  s.rest = Number(amount % 100n)
}
function step(s, manual = -1) {
  if (s.ending || (!s.auto && manual < 0)) return
  const w = cohort(s),
    f = forecast(s, w, manual),
    mult = scale(s)
  if (!s.p) {
    s.flip[f.pick] = !s.flip[f.pick]
    s.last = f.pick
    s.order = -1
    s.turns++
  }
  if (!ready(s)) {
    if (s.p < 2) for (const i of tri) s.habit[i] += f.out[i]
    if (s.p === 4) for (const i of tri) s.voice[ends(i, s.flip[i])[0]] += BigInt(f.out[i])
    if (s.pool) s.shared++
    else s.alone++
  }
  s.stock = f.stock
  account(s, f.raw, mult)
  if (s.auto) {
    s.seconds++
    const { credit, debit, carry } = proof(s, f)
    s.ink -= debit
    s.dust += f.raw
    s.ink = Math.min(99999, s.ink + Math.floor(s.dust / 500))
    s.dust %= 500
    if (!ready(s)) {
      s.carry = carry
      const g = targets(s)
      for (const i of tri) s.work[i] = Math.min(g[i], s.work[i] + credit[i])
      if (!sum(missing(s))) {
        if (!s.back && double(s)) s.back = true
        else {
          s.r++
          s.back = false
        }
        s.work = zeros()
      }
    }
    if (++s.age >= w.size) {
      s.batch++
      s.age = 0
      if (s.insure) s.pool = cohort(s).sick === 3
      delegate(s, cohort(s))
    }
  }
}
function advance(s, seconds) {
  if (!s.auto || s.ending) return
  // Once an edition awaits a decision, identical seasons can be skipped exactly.
  const seen = new Map()
  while (seconds > 0) {
    if (ready(s) && !s.age && seconds > 3000 && s.ink === 99999) {
      const key = [s.batch % 72, ...s.stock, ...s.flip, ...s.staff, s.root, s.tip, s.order].join()
      const old = seen.get(key)
      if (old) {
        const duration = s.seconds - old.seconds,
          n = Math.floor((seconds - 1) / duration)
        if (n) {
          for (const k of ['age', 'seconds', 'batch', 'shared', 'alone', 'turns']) s[k] += (s[k] - old[k]) * n
          for (const i of tri) {
            s.habit[i] += (s.habit[i] - old.habit[i]) * n
            s.voice[i] += (BigInt(s.voice[i]) - BigInt(old.voice[i])) * BigInt(n)
          }
          const add =
            ((BigInt(s.total) - BigInt(old.total)) * 100n + BigInt(s.rest - old.rest)) * BigInt(n) +
            BigInt(s.rest)
          s.total += add / 100n
          s.rest = Number(add % 100n)
          s.dust = (((s.dust + (s.dust - old.dust) * n) % 500) + 500) % 500
          seconds -= n * duration
          continue
        }
      } else seen.set(key, { ...s, habit: s.habit.slice(), voice: s.voice.slice() })
    }
    step(s)
    seconds--
  }
}
