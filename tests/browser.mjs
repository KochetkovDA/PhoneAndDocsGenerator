import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { fillForm } from '../app/core/fill.ts'
import { testAutofill } from './autofill.mjs'
const path = resolve(process.env.EXTENSION_DIR || 'dist')
const extensionName = 'Генератор документа и телефона'
const ctx = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  executablePath: process.env.TEST_CHROME,
  headless: true,
  viewport: { width: 360, height: 600 },
  args: ['--disable-extensions-except=' + path, '--load-extension=' + path],
})
try {
  const page = ctx.pages()[0]
  page.setDefaultTimeout(5000)
  await page.goto('chrome://extensions')
  const id = await page
    .locator('extensions-item')
    .filter({ hasText: extensionName })
    .getAttribute('id')
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('chrome-extension://' + id + '/index.html')
  assert.equal(await page.title(), extensionName)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('Новая пара').click()
  await page.locator('main').screenshot({ path: '.output/light.png' })
  const pair = await page.locator('strong').allTextContents()
  await page.getByTitle('В избранное').click()
  await button('Избранное').click()
  await page.locator('textarea').fill('Комментарий')
  await page.reload()
  await button('Избранное').click()
  assert.equal(await page.locator('textarea').inputValue(), 'Комментарий')
  assert.deepEqual(await page.locator('strong').allTextContents(), pair)
  await page.getByTitle('Назад').click()
  await page.getByTitle('Настройки').click()
  await page.locator('select').selectOption('dark')
  const download = page.waitForEvent('download')
  await button('Экспорт').click()
  const file = await (await download).path()
  page.once('dialog', (dialog) => dialog.accept())
  await button('Очистить историю').click()
  await page.getByTitle('Назад').click()
  await button('История').click()
  await page.locator('article').first().waitFor()
  assert.equal(await page.locator('article').count(), 1)
  await page.getByTitle('Назад').click()
  await page.getByTitle('Настройки').click()
  await page.locator('input[type=file]').setInputFiles(file)
  await page.getByText('История восстановлена').waitFor()
  await page.getByTitle('Назад').click()
  await button('История').click()
  await page.locator('article').nth(1).waitFor()
  assert.equal(await page.locator('article').count(), 2)
  await page.getByTitle('Назад').click()
  await page.getByTitle('Настройки').click()
  await page.getByLabel('Казахстан').uncheck()
  await page.reload()
  await button('Новая пара').waitFor()
  assert.equal(await page.locator('nav button').count(), 7)
  await page.locator('main').screenshot({ path: '.output/dark.png' })
  for (const b of await page.locator('nav button').all()) {
    await b.click()
    assert.ok(await page.locator('main').evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  assert.deepEqual(errors, [])
  const form = await ctx.newPage()
  await testAutofill(form)
  await form.setContent('<form><input type="tel"><input name="passport"><input name="otp"></form>')
  const fillFormSource = (...args) =>
    '(' + fillForm.toString() + ')(...' + JSON.stringify(args) + ').then(r=>r.changed)'
  const run = () => form.evaluate(fillFormSource('+79000000000', '4521000000', 'RU', '9000000000'))
  assert.equal(await run(), 2)
  assert.equal(await run(), 0)
  assert.equal(await form.locator('[name=otp]').inputValue(), '')
  await form.setContent('<input type="tel"><input type="tel"><input name="passport" value="123">')
  assert.equal(await run(), 0)
  assert.equal(await form.locator('[name=passport]').inputValue(), '123')
  const fillKz = () =>
    form.evaluate(fillFormSource('+77011234567', '900101300001', 'KZ', '7011234567'))
  await form.setContent(
    '<form><input type="tel" name="iin"><input name="phone" maxlength="10"><input type="tel" name="other"></form>',
  )
  assert.equal(await fillKz(), 2)
  assert.equal(await form.locator('[name=phone]').inputValue(), '7011234567')
  assert.equal(await form.locator('[name=iin]').inputValue(), '900101300001')
  assert.equal(await form.locator('[name=other]').inputValue(), '')
  await form.setContent('<input type="tel"><input placeholder="Телефон для связи">')
  assert.equal(await fillKz(), 1)
  assert.equal(await form.locator('[type=tel]').inputValue(), '+77011234567')
  await form.setContent(
    '<input type="tel" name="phone" value="+7 (7__) ___-__-__"><input name="iin">',
  )
  assert.equal(await fillKz(), 2)
  assert.equal(await form.locator('[name=phone]').inputValue(), '+7 (701) 123-45-67')
  await form.setContent('<input type="tel" name="phone"><input name="idNumber">')
  assert.equal(
    await form.evaluate(fillFormSource('+27821234567', '9001010000080', 'ZA', '821234567')),
    2,
  )
  assert.equal(await form.locator('[name=phone]').inputValue(), '+27821234567')
  await form.setContent(
    '<form><input type="tel" value="+7 (___) ___-__-__"><input name="passport"></form>',
  )
  assert.equal(await run(), 2, 'Пустая маска с кодом страны')
  assert.equal(await form.locator('input[type=tel]').inputValue(), '+7 (900) 000-00-00')
  await form.setContent('<input type="tel" value="+7 (912) ___-__-__">')
  assert.equal(await run(), 0, 'Не менять частично введённый телефон')
  await form.setContent(
    '<input type="tel" autocomplete="tel-country-code" value="+7"><input type="tel" autocomplete="tel-national">',
  )
  assert.equal(await run(), 1)
  assert.equal(await form.locator('[autocomplete=tel-national]').inputValue(), '9000000000')
  await form.setContent(
    '<span id="label">Телефон</span><input aria-labelledby="label" maxlength="10">',
  )
  assert.equal(await run(), 1)
  assert.equal(await form.locator('input').inputValue(), '9000000000')
  await form.setContent(
    '<form><input type="tel"></form><form><input inputmode="tel" value="+7"><input name="passport"></form>',
  )
  assert.equal(await run(), 2)
  assert.equal(await form.locator('form:first-child input').inputValue(), '')
  assert.equal(await form.locator('[inputmode=tel]').inputValue(), '+79000000000')
  await form.setContent('<span>+7</span><input name="phone">')
  assert.equal(await run(), 1)
  assert.equal(await form.locator('input').inputValue(), '9000000000')
  console.log('OK: MV3, обе темы, история, избранное, настройки, поля формы')
} finally {
  await ctx.close()
}
