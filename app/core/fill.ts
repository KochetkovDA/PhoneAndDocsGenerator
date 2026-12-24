// Chrome serializes this function. Keep it independent of the popup.
export function fillForm(phone: string, doc: string, code: string, national: string) {
  const fields = Array.from(document.querySelectorAll('input')).filter(
    (el) =>
      ['text', 'tel', 'number', 'search'].includes(el.type) &&
      !el.matches(':disabled') &&
      !el.readOnly &&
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
      ...Array.from(
        el.getAttribute('aria-labelledby')?.split(/\s+/) ?? [],
        (id) => document.getElementById(id)?.textContent,
      ),
      ...Array.from(el.labels ?? [], (l) => l.textContent),
    ]
      .join(' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .replace(/[-_]/g, ' ')
  const prefix = phone.slice(0, phone.length - national.length)
  const digits = (s: string) => s.replace(/\D/g, '')
  const marker = /[_#xхXХ]/g

  function emptyPhone(el: HTMLInputElement) {
    const value = el.value.trim()
    if (!value) return true
    if (!/^[+\d\s()_#xхXХ.-]+$/.test(value)) return false
    const fixed = digits(value)
    if (!fixed) return true
    return (
      fixed === digits(prefix) &&
      (value.startsWith('+') || value.match(marker)?.length === national.length)
    )
  }

  function phoneValue(el: HTMLInputElement) {
    const mask = el.value.match(marker) ? el.value : el.placeholder
    const slots = mask.match(marker)?.length
    const fixed = digits(mask)
    const separatePrefix = el.previousElementSibling
    const dialCode =
      separatePrefix instanceof HTMLInputElement
        ? separatePrefix.value
        : separatePrefix?.textContent?.trim()
    const local =
      el.autocomplete.endsWith('tel-national') ||
      el.maxLength === national.length ||
      dialCode === prefix
    if (
      el.type !== 'number' &&
      slots === national.length &&
      /^[+\d\s()_#xхXХ.-]+$/.test(mask) &&
      (!fixed || fixed === digits(prefix)) &&
      (el.maxLength < 0 || el.maxLength >= mask.length)
    ) {
      let index = 0
      return mask.replace(marker, () => national.charAt(index++))
    }
    if (local) return national
    if (el.type === 'number' || el.maxLength === phone.length - 1) return phone.slice(1)
    return phone
  }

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
      el.inputMode === 'tel' ||
      /^\+\d{1,3}[\s(.-]*[_#xх]/i.test(el.placeholder || el.value) ||
      /телефон|мобил|phone|mobile|msisdn|тел\.|телефона|teléfono|celular|\btel\b/.test(s)
    const isDoc =
      terms[code]?.test(s) || /document|документ|national id|identity number|id number/.test(s)
    if (isDoc) {
      if (!el.value.trim()) docs.push(el)
    } else if (isPhone && emptyPhone(el)) phones.push(el)
  }
  const d = docs.length === 1 ? docs[0] : undefined
  const candidates = d?.form ? phones.filter((field) => field.form === d.form) : phones
  const p = candidates.length === 1 ? candidates[0] : undefined
  if (p && d && p.form !== d.form) return 0

  function set(el: HTMLInputElement | undefined, value: string) {
    if (
      !el ||
      !el.isConnected ||
      (el === p ? !emptyPhone(el) : Boolean(el.value.trim())) ||
      (el.maxLength > 0 && value.length > el.maxLength)
    )
      return 0
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setter?.call(el, value)
    el.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        composed: true,
        data: value,
        inputType: 'insertText',
      }),
    )
    el.dispatchEvent(new Event('change', { bubbles: true }))
    if (el === p) return Number(digits(el.value).endsWith(national))
    return Number(Boolean(el.value))
  }

  const phoneFilled = p ? set(p, phoneValue(p)) : 0
  return phoneFilled + set(d, doc)
}
