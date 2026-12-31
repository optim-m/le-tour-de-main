const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  })
  try {
    const ctx = await b.newContext({ hasTouch: true, viewport: { width: 320, height: 568 } })
    const pg = await ctx.newPage(),
      errors = []
    pg.on('pageerror', (e) => errors.push(String(e)))
    pg.on('dialog', (d) => d.accept())
    await pg.goto(pathToFileURL('../Le-tour-de-main.html').href)
    const tap = (sel) => pg.locator(sel).tap({ timeout: 4000 })
    const count = () => pg.locator('output').innerText()
    await tap('[data-a="turn:0"]')
    await pg.waitForFunction(() => document.querySelector('output').innerText === '12')
    await tap('#files')
    const download = pg.waitForEvent('download')
    await tap('#download')
    const filename = await (await download).path()
    const bytes = fs.readFileSync(filename)
    const upload = (buffer) =>
      pg.locator('#upload').setInputFiles({ name: 'partie.json', mimeType: 'application/json', buffer })
    await upload(Buffer.from('{"bad":true}'))
    await pg.waitForSelector('#msg:not(:empty)')
    assert.equal(await count(), '12')
    await tap('dialog form button')
    await tap('[data-a="turn:2"]')
    await pg.waitForFunction(() => document.querySelector('output').innerText === '26')
    await tap('#files')
    await upload(bytes)
    await pg.waitForFunction(() => document.querySelector('output').innerText === '12')
    await tap('#files')
    await tap('#restore')
    await pg.waitForFunction(() => document.querySelector('output').innerText === '26')
    await pg.reload()
    await pg.waitForFunction(() => document.querySelector('output').innerText === '26')
    await pg.evaluate(() => localStorage.setItem(mainKey, 'x'))
    await pg.reload()
    await pg.waitForSelector('#notice:not(:empty)')
    await tap('#files')
    await tap('#restore')
    await pg.waitForSelector('#dialog', { state: 'hidden' })
    await pg.waitForFunction(() => document.querySelector('output').innerText === '12')
    await pg.evaluate(() => localStorage.setItem(mainKey, encode(game, Date.now() + 10000)))
    await pg.reload()
    await pg.waitForSelector('#notice:not(:empty)')
    assert.equal(await count(), '12')
    assert.deepEqual(errors, [])
    console.log('OK · fichier autonome, tactile, export, import, secours, horloge')
  } finally {
    await b.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
