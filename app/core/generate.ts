import { parsePhoneNumberFromString } from 'libphonenumber-js/max'

import { countries, type Country } from './countries.ts'
import { curpCheck, iinCheck, pinflCheck, verhoeff } from './checksums.ts'

const rand = (n: number) => Math.floor(Math.random() * n)
const pick = (s: string) => {
  const values = s.split(' ')
  return values[rand(values.length)]!
}
const digits = (n: number) => String(rand(10 ** n)).padStart(n, '0')

export function phone(code: Country) {
  const { prefixes, nationalLength } = countries[code]
  for (let i = 0; i < 100; i++) {
    const prefix = pick(prefixes)
    const p = parsePhoneNumberFromString(prefix + digits(nationalLength - prefix.length), code)
    if (
      p?.country === code &&
      p.isValid() &&
      ['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(p.getType() || '')
    ) {
      return String(p.number)
    }
  }
  throw Error('Нет подходящего номера')
}

export const displayPhone = (value: string) =>
  parsePhoneNumberFromString(value)?.formatInternational() ?? value

export function documentNumber(code: Country): string {
  const date = new Date(Date.UTC(1970, 0, 1 + rand(10957)))
    .toISOString()
    .slice(0, 10)
    .replaceAll('-', '')
  const ymd = date.slice(2)
  const dm = date.slice(6) + date.slice(4, 6)
  const sex = pick('3 4')
  switch (code) {
    case 'RU':
      return pick('45 40 46 65 03 92') + (10 + rand(15)) + (100001 + rand(899899))
    case 'KZ': {
      for (;;) {
        const s = ymd + sex + digits(4)
        const check = iinCheck(s)
        if (check < 10) return s + check
      }
    }
    case 'UZ': {
      const s = sex + dm + ymd.slice(0, 2) + pick('204 201 202 203') + digits(3)
      return s + pinflCheck(s)
    }
    case 'KG':
      return pick('1 2') + dm + date.slice(0, 4) + '0' + digits(4)
    case 'ZA': {
      const s = ymd + digits(4) + '08'
      const sum = [...s].reduce(
        (a, d, i) => a + (i % 2 ? Number(d) * 2 - (Number(d) > 4 ? 9 : 0) : Number(d)),
        0,
      )
      return s + ((10 - (sum % 10)) % 10)
    }
    case 'IN': {
      const s = String(2 + rand(8)) + digits(10)
      return s + verhoeff(s)
    }
    case 'PH':
      return digits(12)
    case 'MX': {
      const s =
        pick('GARM LOPE ROLA MORA HERA') +
        ymd +
        pick('H M') +
        pick('DF JC MC NL PL YN') +
        pick('RNR PRT MRS LNC NDR') +
        digits(1)
      return s + curpCheck(s)
    }
  }
}
