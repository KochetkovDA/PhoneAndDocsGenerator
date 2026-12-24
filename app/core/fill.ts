// Chrome serializes this function. Keep it independent of the popup.
export function fillForm(phone: string, doc: string, code: string, national: string) {
  const fields = Array.from(document.querySelectorAll('input')).filter(
    (el) =>
      ['text', 'tel', 'number', 'search'].includes(el.type) &&
      !el.matches(':disabled') &&
      !el.readOnly &&
      !el.value.trim() &&
      el.getClientRects().length &&
      getComputedStyle(el).visibility === 'visible',
  )
  const terms: Record<string, RegExp> = {
    RU: /паспорт|passport/,
    KZ: /иин|\biin\b|жсн/,
    UZ: /пинфл|pinfl|jshshir/,
    KG: /пин(?![а-я])|персональный номер|personal number|инн/,
    ZA: /south african id|sa id|id number|identity number/,
    IN: /aadh?aar|aadhar/,
    PH: /\bpsn\b|philsys|national id/,
    MX: /curp/,
  }
  const describe = (el: HTMLInputElement) =>
    [
      el.name,
      el.id,
      el.placeholder,
      el.getAttribute('aria-label'),
      el.autocomplete,
      ...Array.from(el.labels ?? [], (l) => l.textContent),
    ]
      .join(' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .replace(/[-_]/g, ' ')
  const phones: HTMLInputElement[] = [],
    docs: HTMLInputElement[] = []
  for (const el of fields) {
    const s = describe(el)
    if (
      /otp|verification|sms|код подтверждения|пароль|password|cvv|secret|one time|серия|expiry|код страны|country code|area code/.test(
        s,
      )
    )
      continue
    const isPhone =
      el.type === 'tel' ||
      /телефон|мобил|phone|mobile|тел\.|телефона|teléfono|celular|\btel\b/.test(s)
    const isDoc =
      terms[code]?.test(s) || /document|документ|national id|identity number|id number/.test(s)
    if (isDoc) docs.push(el)
    else if (isPhone) phones.push(el)
  }
  const p = phones.length === 1 ? phones[0] : undefined
  const d = docs.length === 1 ? docs[0] : undefined
  if (p && d && p.form !== d.form) return 0

  function set(el: HTMLInputElement | undefined, value: string) {
    if (
      !el ||
      !el.isConnected ||
      el.value.trim() ||
      (el.maxLength > 0 && value.length > el.maxLength)
    )
      return 0
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setter?.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return Number(Boolean(el.value))
  }

  const local = p?.autocomplete === 'tel-national' || p?.maxLength === national.length
  const value = local
    ? national
    : p?.type === 'number' || p?.maxLength === phone.length - 1
      ? phone.slice(1)
      : phone
  return set(p, value) + set(d, doc)
}
