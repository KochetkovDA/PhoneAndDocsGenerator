import assert from 'node:assert/strict'
import { cp, readFile, writeFile, mkdtemp } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

// Only the disposable test copy gets access to the mock origin.
// A normal browser grants activeTab when the user opens the toolbar popup.
const dir = await mkdtemp(resolve('.output', 'popup-test-'))
await cp(resolve(process.env.EXTENSION_DIR || 'dist'), dir, { recursive: true, dereference: true })
const manifestPath = resolve(dir, 'manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
manifest.host_permissions = ['http://127.0.0.1/*']
await writeFile(manifestPath, JSON.stringify(manifest))

const ctx = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  executablePath: process.env.TEST_CHROME,
  headless: true,
  args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
})
try {
  const popup = ctx.pages()[0]
  ctx.setDefaultTimeout(5000)
  await popup.goto('chrome://extensions')
  const id = await popup
    .locator('extensions-item')
    .filter({ hasText: manifest.name })
    .getAttribute('id')
  await popup.goto('chrome-extension://' + id + '/index.html')
  await popup.getByTitle('Казахстан', { exact: true }).click()
  const form = await ctx.newPage()
  await form.route('http://127.0.0.1/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<form><input name="phone" type="tel" placeholder="+7 (7__) ___-__-__"><input name="iin" type="tel"></form>',
    }),
  )
  await form.goto('http://127.0.0.1/')
  await form.bringToFront()
  const values = () =>
    form.locator('input').evaluateAll((fields) => fields.map((el) => el.value.replace(/\D/g, '')))
  const click = async (selector) => popup.locator(selector).evaluate((el) => el.click())

  async function fill() {
    const pair = (await popup.locator('strong').allTextContents()).map((s) => s.replace(/\D/g, ''))
    await click('.primary')
    await popup.locator('[role=status]').waitFor()
    console.log(await popup.locator('[role=status]').textContent())
    return pair
  }

  const first = await fill()
  assert.deepEqual(await values(), first)
  await popup.reload()
  await click('.actions button:first-child')
  const second = await fill()
  assert.notDeepEqual(first, second)
  assert.deepEqual(await values(), second)
  await form.locator('[name=phone]').fill('1234')
  await popup.reload()
  await click('.actions button:first-child')
  const third = await fill()
  assert.deepEqual(await values(), ['1234', third[1]])
  for (const [markup, skip] of [
    ['<span>+7 7</span><input type="tel" name="phone" maxlength="9">', 2],
    ['<span>+7 (7)</span><input type="tel">', 2],
    [
      '<input name="phone" type="tel" oninput="if(this.value.startsWith(\'+\')) this.value=\'\'">',
      1,
    ],
    [
      '<input name="phone" type="tel" oninput="this.value=this.value.replace(/\\D/g,\'\').slice(0,10)">',
      1,
    ],
  ]) {
    await form.setContent('<form>' + markup + '<input name="iin"></form>')
    await popup.reload()
    const pair = await fill()
    assert.deepEqual(await values(), [pair[0].slice(skip), pair[1]])
  }
  console.log('OK: popup → chrome.scripting → KZ')
} finally {
  await ctx.close()
}
