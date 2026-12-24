import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePhoneNumber } from 'libphonenumber-js/max'
import { codes } from '../app/core/countries.ts'
import { phone, documentNumber } from '../app/core/generate.ts'
import { verhoeff, curpCheck, pinflCheck, iinCheck } from '../app/core/checksums.ts'

test('Контрольные примеры', () => {
  assert.equal(verhoeff('236'), 3)
  assert.equal(verhoeff('12345'), 1)
  assert.equal(pinflCheck('3121093204024'), 7)
  assert.equal(curpCheck('GODE561231HDFRRN0'), 0)
})
for (const code of codes)
  test(code, () => {
    for (let i = 0; i < 200; i++) {
      const p = parsePhoneNumber(phone(code))
      assert.equal(p.country, code)
      assert.ok(p.isValid())
      const doc = documentNumber(code)
      const base = doc.slice(0, -1),
        check = Number(doc.at(-1))
      const patterns = {
        RU: /^\d{10}$/,
        KZ: /^\d{6}[34]\d{5}$/,
        UZ: /^[34]\d{13}$/,
        KG: /^[12]\d{4}19\d{7}$/,
        IN: /^[2-9]\d{11}$/,
        ZA: /^\d{10}08\d$/,
        PH: /^\d{12}$/,
        MX: /^[A-Z][AEIOU][A-Z]{2}\d{6}[HM][A-Z]{5}\d{2}$/,
      }
      assert.match(doc, patterns[code])
      if (code === 'ZA')
        assert.equal(
          [...doc]
            .reverse()
            .reduce((s, c, i) => s + Number(c) * (1 + (i % 2)) - (i % 2 && +c > 4 ? 9 : 0), 0) % 10,
          0,
        )
      if (code === 'KZ') assert.equal(check, iinCheck(base))
      if (code === 'UZ') assert.equal(check, pinflCheck(base))
      if (code === 'IN') assert.equal(verhoeff(doc, 0), 0)
      if (code === 'MX') assert.equal(check, curpCheck(base))
    }
  })
