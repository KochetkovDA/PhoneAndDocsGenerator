const weighted = (s: string, weights: number[]) =>
  [...s].reduce((sum, d, i) => sum + Number(d) * weights[i % weights.length]!, 0)

export function iinCheck(s: string) {
  const a = weighted(s, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) % 11
  return a === 10 ? weighted(s, [3, 4, 5, 6, 7, 8, 9, 10, 11, 1, 2]) % 11 : a
}

export const pinflCheck = (s: string) => weighted(s, [7, 3, 1]) % 10

// Verhoeff permutation and multiplication in D5.
const perm = [
  '0123456789',
  '1576283094',
  '5803796142',
  '8916043527',
  '9453126870',
  '4286573901',
  '2793806415',
  '7046913258',
]

export function verhoeff(s: string, offset = 1) {
  let c = 0
  for (const [i, digit] of [...s].reverse().entries()) {
    const b = Number(perm[(i + offset) % 8]![Number(digit)])
    c = ((c + (c < 5 ? b : -b) + 10) % 5) + (c < 5 === b < 5 ? 0 : 5)
  }
  return c > 0 && c < 5 ? 5 - c : c
}

export function curpCheck(s: string) {
  const alphabet = '0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'
  const sum = [...s].reduce((total, ch, i) => total + alphabet.indexOf(ch) * (18 - i), 0)
  return (10 - (sum % 10)) % 10
}
