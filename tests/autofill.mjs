import assert from 'node:assert/strict'
import { parsePhoneNumber } from 'libphonenumber-js/max'
import { codes } from '../app/core/countries.ts'
import { documentNumber, phone } from '../app/core/generate.ts'
import { fillForm } from '../app/core/fill.ts'

const documentNames = {
  RU: 'passportNumber',
  KZ: 'iin',
  UZ: 'jshshir',
  KG: 'pinNumber',
  ZA: 'idNumber',
  IN: 'aadhaarNumber',
  PH: 'psn',
  MX: 'curp',
}

export async function testAutofill(page) {
  const failures = []
  for (const code of codes) {
    const number = phone(code)
    const doc = documentNumber(code)
    const parsed = parsePhoneNumber(number)
    const local = String(parsed.nationalNumber)
    const prefix = '+' + parsed.countryCallingCode
    const args = JSON.stringify([number, doc, code, local])
    const run = () =>
      page.evaluate('(' + fillForm.toString() + ')(...' + args + ').then(r=>r.changed)')
    const slots = '_'.repeat(local.length - 1)
    const mask = prefix + ' (' + local[0] + slots.slice(0, 2) + ') ' + slots.slice(2)
    const formatted = prefix + ' (' + local.slice(0, 3) + ') ' + local.slice(3)
    const cases = [
      ['name', '<input name="phone"><input type="tel" name="other">', number],
      ['tel', '<input type="tel"><input placeholder="Phone">', number],
      ['maxlength', '<input name="phone" maxlength="' + local.length + '">', local],
      ['country', '<span>' + prefix + '</span><input type="tel">', local],
      [
        'selector',
        '<select><option value="' +
          prefix +
          '">' +
          code +
          ' ' +
          prefix +
          '</option></select><input name="phone">',
        local,
      ],
      ['mask', '<input name="phone" value="' + mask + '">', formatted],
      ['national', '<input type="tel" autocomplete="tel-national">', local],
      ['international', '<input name="phone" value="' + prefix + '">', number],
    ]
    const trunk = ['KG', 'ZA', 'PH'].includes(code) ? '0' : ['RU', 'KZ'].includes(code) ? '8' : ''
    if (trunk)
      cases.push(['trunk', '<input type="tel" value="' + trunk + '_' + slots + '">', trunk + local])
    for (const [name, markup, expected] of cases) {
      await page.setContent(
        '<form>' +
          markup +
          '<input type="tel" name="' +
          documentNames[code] +
          '"><input type="tel" autocomplete="one-time-code"></form>',
      )
      const values = () =>
        page.locator('input').evaluateAll((fields) => fields.map((el) => el.value))
      const count = await run()
      const filled = await values()
      const repeat = await run()
      const result = await values()
      try {
        assert.equal(count, 2)
        assert.equal(filled[0], expected)
        assert.equal(filled.at(-2), doc)
        assert.equal(filled.at(-1), '')
        if (filled.length === 4) assert.equal(filled[1], '')
        assert.equal(repeat, 0)
        assert.deepEqual(result, filled)
      } catch (error) {
        failures.push(code + ' ' + name + ': ' + error.message)
      }
    }
    console.log(code, cases.length, 'форм')
  }
  assert.equal(failures.length, 0, failures.join('\n'))
}
