// Chrome serializes this function. Keep it independent of the popup.
export async function fillForm(phone: string, doc: string, code: string, national: string) {
  // Chrome keeps this isolated world alive between popup openings on the same page.
  type Written = { actual: string; requested: string; mask: string }
  const scope = globalThis as typeof globalThis & {
    __generatorFields?: WeakMap<HTMLInputElement, Written>
  }
  const written = (scope.__generatorFields ??= new WeakMap<HTMLInputElement, Written>())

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
    KG: /\bpin (?:number|no)\b|пин(?![а-я])|персональный номер|personal number|инн/,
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

  const trunk = ['KG', 'ZA', 'PH'].includes(code) ? '0' : ['RU', 'KZ'].includes(code) ? '8' : ''

  // Only accept a mask when its fixed digits agree with the generated number.
  function formatMask(mask: string) {
    if (!/^[+\d\s()_#xхXХ.-]+$/.test(mask) || !mask.match(marker)) return
    const template = mask.replace(/[^\d_#xхXХ]/g, '')
    const options = mask.startsWith('+') ? [digits(phone)] : [national, digits(phone)]
    if (trunk && !mask.startsWith('+')) options.push(trunk + national)
    const match = options.find(
      (number) =>
        number.length === template.length &&
        [...template].every((ch, i) => !/\d/.test(ch) || ch === number[i]),
    )
    if (!match) return
    let index = 0
    return mask.replace(/[\d_#xхXХ]/g, () => match.charAt(index++))
  }

  function emptyPhone(el: HTMLInputElement) {
    const value = el.value.trim()
    if (!value || value === prefix) return true
    if (code === 'KZ' && /^\+7[\s(-]*7[\s()_#xхXХ.-]*$/.test(value)) return true
    if (!/^[+\d\s()_#xхXХ.-]+$/.test(value)) return false
    const fixed = digits(value)
    if (!fixed) return true
    if (value.startsWith('+') && fixed === digits(prefix)) return true
    // A user-entered partial number must never be treated as the initial mask.
    return (value === el.defaultValue || value === el.placeholder) && Boolean(formatMask(value))
  }

  function hasSeparatePrefix(el: HTMLInputElement) {
    const previous = el.previousElementSibling
    if (previous instanceof HTMLSelectElement) {
      const label = previous.selectedOptions[0]?.textContent ?? ''
      return previous.value === prefix || label.match(/\+\d{1,3}\b/)?.[0] === prefix
    }
    if (previous instanceof HTMLInputElement) return previous.value === prefix
    return previous?.textContent?.trim() === prefix
  }

  function hasFixedKzDigit(el: HTMLInputElement) {
    const dial = el.previousElementSibling?.textContent?.trim() || ''
    return (
      code === 'KZ' &&
      national.startsWith('7') &&
      (el.maxLength === 9 || /^\+7[\s(]*7\)?$/.test(dial))
    )
  }

  function phoneValue(el: HTMLInputElement) {
    const mask = el.value.match(marker) ? el.value : written.get(el)?.mask || el.placeholder
    if (hasFixedKzDigit(el)) return national.slice(1)
    const formatted = formatMask(mask)
    if (
      formatted &&
      el.type !== 'number' &&
      (el.maxLength < 0 || el.maxLength >= formatted.length)
    ) {
      return formatted
    }
    if (
      el.autocomplete.endsWith('tel-national') ||
      el.maxLength === national.length ||
      hasSeparatePrefix(el)
    )
      return national
    if (el.type === 'number' || el.maxLength === phone.length - 1) return phone.slice(1)
    return phone
  }

  const phones: HTMLInputElement[] = []
  const docs: HTMLInputElement[] = []
  const namedPhone = (field: HTMLInputElement) => field.name.toLowerCase() === 'phone'
  for (const el of fields) {
    const s = describe(el)
    if (
      /otp|verification|sms|код подтверждения|пароль|password|cvv|secret|one time|серия|expiry|код страны|country code|area code/.test(
        s,
      )
    )
      continue
    const phoneHint =
      el.inputMode === 'tel' ||
      /^\+\d{1,3}[\s(.-]*[_#xх]/i.test(el.placeholder || el.value) ||
      /телефон|мобил|phone|mobile|msisdn|тел\.|телефона|teléfono|celular|\btel\b/.test(s)
    const isDoc =
      terms[code]?.test(s) || /document|документ|national id|identity number|id number/.test(s)
    if (namedPhone(el)) {
      phones.push(el)
    } else if (isDoc) {
      docs.push(el)
    } else if (el.type === 'tel' || phoneHint) {
      phones.push(el)
    }
  }
  const d = docs.length === 1 ? docs[0] : undefined
  const candidates = d?.form ? phones.filter((field) => field.form === d.form) : phones
  // Rank before checking emptiness so a second click cannot fill a backup phone.
  const named = candidates.filter(namedPhone)
  const tel = candidates.filter((field) => field.type === 'tel')
  const preferred = named.length ? named : tel.length ? tel : candidates
  const p =
    preferred.length === 1
      ? preferred[0]
      : preferred.find((field) => field === document.activeElement)

  function write(el: HTMLInputElement, value: string) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setter?.call(el, value)
    el.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        composed: true,
        data: value,
        inputType: 'insertReplacementText',
      }),
    )
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }

  function accepted(el: HTMLInputElement) {
    if (!el.isConnected) return false
    if (el !== p) return el.value.replace(/[\s-]/g, '').toUpperCase() === doc
    const actual = digits(el.value)
    return (
      actual === national ||
      actual === digits(phone) ||
      (trunk && actual === trunk + national) ||
      (hasFixedKzDigit(el) && actual === national.slice(1))
    )
  }

  type Status = 'missing' | 'ambiguous' | 'same' | 'occupied' | 'length' | 'rejected' | 'filled'

  async function set(
    el: HTMLInputElement | undefined,
    requested: string,
    multiple: boolean,
  ): Promise<Status> {
    if (!el) return multiple ? 'ambiguous' : 'missing'
    if (!el.isConnected || (p && d && p.form !== d.form)) return 'missing'
    const previous = written.get(el)
    const ours = previous && el.value === previous.actual
    if (ours && previous.requested === requested) return 'same'
    if (!ours && (el === p ? !emptyPhone(el) : Boolean(el.value.trim()))) return 'occupied'

    const mask = el.value.match(marker) ? el.value : previous?.mask || el.placeholder
    const value = el === p ? phoneValue(el) : doc
    if (el.maxLength > 0 && value.length > el.maxLength) return 'length'
    const before = el.value
    write(el, value)
    const immediate = el.value
    // Let controlled components and input masks apply their own formatting.
    await new Promise((resolve) => setTimeout(resolve, 30))
    if (
      el === p &&
      el.isConnected &&
      !accepted(el) &&
      (emptyPhone(el) ||
        (code === 'KZ' &&
          el.value === immediate &&
          digits(immediate) === digits(phone).slice(0, 10))) &&
      value !== national &&
      (el.maxLength < 0 || el.maxLength >= national.length)
    ) {
      write(el, national)
      await new Promise((resolve) => setTimeout(resolve, 30))
    }
    if (!accepted(el)) {
      if (el.isConnected && emptyPhone(el) && before && ours) write(el, before)
      return 'rejected'
    }
    written.set(el, { actual: el.value, requested, mask })
    return 'filled'
  }

  const phoneStatus = await set(p, phone, preferred.length > 1)
  const docStatus = await set(d, doc, docs.length > 1)
  return {
    phone: phoneStatus,
    doc: docStatus,
    changed: Number(phoneStatus === 'filled') + Number(docStatus === 'filled'),
  }
}
