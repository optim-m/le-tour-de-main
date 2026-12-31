const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const { play, E } = require('./play.cjs')
const url = process.env.URL || 'http://localhost:8421/docs/'
async function test() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const errors = []
    const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1366, height: 768 } })
    const pg = await ctx.newPage()
    pg.on('pageerror', (e) => errors.push(String(e)))
    pg.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
    })
    await pg.goto(url)
    await pg.waitForSelector('[data-a="turn:0"]', { timeout: 3000 }).catch(() => console.log(errors))
    await pg.screenshot({ path: '/tmp/first.png' })
    await pg.locator('[data-a="turn:0"]').press('Enter')
    await pg.waitForFunction(() => document.querySelector('output').innerText === '12')
    await pg.reload()
    assert.equal(await pg.locator('output').innerText(), '12')
    for (const i of [1, 2, 1, 0]) await pg.locator('[data-a="turn:' + i + '"]').tap()
    await pg.locator('[data-a="auto"]').click()
    await pg.locator('[data-a="pool"]').click()
    await pg.locator('[data-a="pin:2"]').click()
    await pg.waitForFunction(() => !document.querySelector('[data-a="gear:2"]').disabled)
    await pg.locator('[data-a="gear:2"]').click()
    await pg.waitForFunction(() => document.querySelector('#status').innerText.includes('hors ligne'))
    await ctx.setOffline(true)
    await pg.reload()
    await pg.waitForSelector('[data-a="pin:2"].on')
    await ctx.setOffline(false)
    const tab = await ctx.newPage()
    await tab.goto(url)
    await tab.locator('[data-a="pin:1"]').click()
    await pg.waitForSelector('[data-a="pin:1"].on')
    await tab.close()
    const snap = play().snap.filter((x) => x.r)
    for (const [i, v] of snap.entries()) {
      await pg.evaluate(
        (raw) => {
          const x = JSON.parse(raw)
          x.total = BigInt(x.total)
          x.voice = x.voice.map(BigInt)
          x.gain = BigInt(x.gain)
          x.version = 1
          delete x.carry
          localStorage.setItem(mainKey, encode(x, Date.now()))
        },
        JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? x.toString() : x)),
      )
      await pg.reload()
      const a = ['pin:2', 'staff:0:1', 'root:2', 'turn:1', 'turn:2'][i]
      const b = pg.locator('[data-a="' + a + '"]')
      const before = await pg.locator('#page').innerText()
      await b.tap()
      await pg.waitForFunction(() => game.version === 2)
      await pg.locator('[data-a="pool"]').press('Enter')
      assert.notEqual(await pg.locator('#page').innerText(), before)
      assert.equal(pg.url(), url)
    }
    await pg.evaluate(() => {
      game.r = ranks[4]
      game.work = zeros()
      game.back = false
      draw(game)
    })
    await pg.locator('[data-a="next"]').click()
    await pg.waitForSelector('.finish')
    await pg.reload()
    await pg.waitForSelector('.finish')
    await pg.locator('#files').click()
    assert.equal(await pg.locator('[data-save]').count(), 1)
    await pg.locator('dialog form button').click()
    let fails = 0
    for (const [width, height] of [
      [1366, 768],
      [1440, 900],
      [390, 844],
      [320, 568],
    ]) {
      await pg.setViewportSize({ width, height })
      for (const s of snap) {
        s.total = 123456789012345678901234567890123456789012345n
        s.back = true
        s.work = [0, 0, 0]
        s.ink = 99999
        s.trained = true
        s.smart = true
        for (const wait of [false, true]) {
          const v = structuredClone(s)
          if (wait) {
            v.back = false
            v.r = E.rank[v.p]
            v.gear = [4, 5, 3]
          }
          const state = JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? x.toString() : x))
          await pg.evaluate((raw) => {
            const x = JSON.parse(raw)
            x.voice = x.voice.map(BigInt)
            x.total = BigInt(x.total)
            x.gain = BigInt(x.gain)
            game = x
            locked = true
            comment = ''
            $('notice').innerHTML =
              'Retour · +' + long(x.total) + ' gestes en 31 536 000 s. Votre décision est attendue.'
            draw(x)
            window.scrollTo(0, 0)
          }, state)
          const result = await pg.evaluate(() => {
            const bad = [],
              doc = document.documentElement
            const buttons = [...document.querySelectorAll('main button')].filter(
              (b) => b.getClientRects().length,
            )
            const mobile = innerWidth < 700
            for (const el of document.querySelectorAll('main *')) {
              const r = el.getBoundingClientRect()
              if (!r.width) continue
              if (
                r.left < -0.5 ||
                r.right > innerWidth + 0.5 ||
                (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
              )
                bad.push([
                  el.tagName,
                  el.className.toString(),
                  el.innerText?.slice(0, 15),
                  'largeur',
                  r.right,
                ])
            }
            for (const b of buttons) {
              const r = b.getBoundingClientRect()
              if (mobile && (r.width < 42 || r.height < 42))
                bad.push(['taille', b.innerText, r.width, r.height])
              b.scrollIntoView({ block: 'center' })
              const q = b.getBoundingClientRect()
              if (!b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)))
                bad.push(['couvert', b.innerText])
            }
            const expected = ['insure', 'pool', 'learn', ...tri.map((i) => 'look:' + i)]
            if (!ready(game)) expected.push('left', ...tri.map((i) => 'trace:' + i))
            else expected.push('next')
            for (const i of tri) {
              if (cost(game, i)) expected.push('gear:' + i)
              if (!game.p || game.p >= 3) expected.push('turn:' + i, 'pin:' + i)
              if (game.p === 1) for (const j of tri) if (i !== j) expected.push('staff:' + i + ':' + j)
              if (game.p === 2) expected.push('root:' + i, 'tip:' + i)
            }
            for (const a of expected) if (!buttons.find((b) => b.dataset.a === a)) bad.push(['absent', a])
            window.scrollTo(0, 0)
            return { h: doc.scrollHeight, w: doc.scrollWidth, bad }
          })
          if ((width > 1000 && result.h > height) || result.w > width || result.bad.length) {
            console.log(width, v.p, wait, result.h, result.w, result.bad.slice(0, 4))
            fails++
          }
          if (width === 1366 || width === 320)
            await pg.screenshot({ path: '/tmp/' + width + '-' + v.p + '-' + wait + '.png', fullPage: true })
        }
      }
    }
    console.log({ fails, errors })
    assert.equal(fails, 0)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
test().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
