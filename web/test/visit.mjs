// With the dev server running, use the same puppeteer-core and CHROME as tap.mjs.
// node test/visit.mjs CHROME [http://localhost:7373/]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'

const campus = JSON.parse(await readFile(new URL('../../campus/rooms.json', import.meta.url), 'utf8'))
const classrooms = campus.filter(r => /^Room [A-Z]?\d+$/.test(r.space) && r.seats)
const origin = process.argv[3] || 'http://localhost:7373/'
const browser = await puppeteer.launch({
  executablePath: process.argv[2], headless: 'shell', args: ['--use-angle=metal', '--enable-gpu', '--mute-audio']
})
try {
  const page = await browser.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  const wait = fn => page.waitForFunction(fn, { timeout: 25000 })
  const search = async value => {
    await page.focus('#q')
    await page.$eval('#q', (el, value) => {
      el.value = value
      el.dispatchEvent(new Event('input'))
    }, value)
    await page.keyboard.press('Enter')
    await wait(() => !document.querySelector('#enter').hidden)
  }
  const current = () => page.evaluate(() => {
    const { inside: I, cam, mode } = window.__uva
    const { x, z } = cam.position, P = I.P
    const id = P.id[P.cell(...P.toUV(x, -z))]
    return [I.on, mode, I.view, document.querySelector('#views button').getAttribute('aria-pressed'),
      P.halls.find(h => h.id === id)?.name, I.n]
  })

  await page.setViewport({ width: 1280, height: 800 })
  await page.goto(origin)
  await wait(() => window.__uva && document.querySelector('#load').classList.contains('off'))
  await search('沉思楼')
  await page.click('#enter')
  await wait(() => __uva.inside.on)
  const lobby = [true, 'walk', 'walk', 'true', 'Lobby', 0]
  assert.deepEqual(await current(), lobby)
  // Let the original flight time elapse to catch a second writer moving the camera outside.
  await new Promise(resolve => setTimeout(resolve, 3600))
  assert.deepEqual(await current(), lobby)
  await page.click('#views button:last-child')
  await page.click('#rooms button:last-child')
  await wait(() => __uva.inside.n === 1 && __uva.mode === 'walk')
  assert.deepEqual(await current(), [true, 'walk', 'walk', 'true', 'Movement studio', 1])
  await page.click('#leave')
  await wait(() => !__uva.inside.on && !document.querySelector('#enter').hidden)
  await page.click('#enter')
  await wait(() => __uva.inside.on)
  assert.deepEqual(await current(), lobby)
  await page.click('#leave')
  await wait(() => !__uva.inside.on)

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.goto(origin + '?lang=zh-CN&place=99&t=invalid&cam=0,bad,1,2,3,4')
  await wait(() => window.__uva && document.querySelector('#load').classList.contains('off'))
  assert.equal(await page.title(), '弗大校园')
  assert.equal(await page.$eval('#clock', el => el.textContent), '15:36')
  assert.equal(await page.evaluate(() => __uva.cam.position.toArray().every(Number.isFinite)), true)
  const stats = await page.evaluate(async rows => {
    const U = __uva, I = U.inside, input = document.querySelector('#q')
    const failures = []
    let seats = 0
    // the rooms are made beside the page: the door opens when they are ready
    const until = async ok => { for (let t = performance.now(); !ok() && performance.now() - t < 20000;) await new Promise(r => setTimeout(r, 20)); return ok() }
    for (const { name, space, seats: count, floor } of rows) {
      const room = space.split(' ')[1]
      input.value = name + ' ' + room
      input.dispatchEvent(new Event('input'))
      const choice = document.querySelector('#hits .on')
      if (!choice) { failures.push([input.value, 'missing']); continue }
      choice.click()
      document.querySelector('#enter').click()
      if (!await until(() => I.on)) { failures.push([input.value, 'entry']); continue }
      const P = I.P, c = U.cam.position
      U.stride(1 / 30, performance.now(), 0, 0)
      I.tick()
      const id = P.id[P.cell(...P.toUV(c.x, -c.z))], h = P.halls.find(h => h.id === id)
      if (!P.b.name.startsWith(name) || h?.room !== room || h.seats !== count ||
        P.floors[I.n].unseated.length || I.n + 1 !== floor || I.solid(c.x, c.z)) {
        failures.push([input.value, P.b.name, h?.name, I.n + 1, P.floors[I.n].unseated])
      } else seats += count
      document.querySelector('#leave').click()
      if (!await until(() => !I.on)) { failures.push([input.value, 'leaving']); break }
    }
    return { failures, seats }
  }, classrooms)
  assert.deepEqual(stats.failures, [])
  assert.ok(classrooms.length > 0)
  await search('clem')
  await page.tap('#enter')
  await wait(() => __uva.inside.on)
  assert.deepEqual((await current()).slice(-2), ['Entrance and service desk', 3])
  await page.tap('#rooms button:first-child')
  await wait(() => __uva.inside.n === 0)
  assert.deepEqual((await current()).slice(-2), ['First-floor study hall', 0])
  await page.tap('#leave')
  await wait(() => !__uva.inside.on)
  await search('North Grounds Recreation Center')
  await page.tap('#enter')
  await wait(() => __uva.inside.on)
  assert.equal((await current())[4], 'Competition Pool')
  await page.tap('#leave')
  await wait(() => !__uva.inside.on)
  await page.tap('#walk')
  await wait(() => __uva.mode === 'walk')
  await page.focus('#time')
  const moved = () => page.evaluate(() => __uva.cam.position.toArray())
  const before = await moved()
  await page.keyboard.down('ArrowUp')
  await page.evaluate(() => __uva.onfoot(.05, performance.now()))
  await page.keyboard.up('ArrowUp')
  const after = await moved()
  assert.ok(Math.hypot(before[0] - after[0], before[2] - after[2]) < .001)
  assert.deepEqual(errors, [])
  console.log('Visit checks passed:', classrooms.length, 'classrooms,', stats.seats, 'seats')
} finally {
  await browser.close()
}
