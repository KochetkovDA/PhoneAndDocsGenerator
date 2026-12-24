/// <reference types="chrome" />
import { parsePhoneNumberFromString } from 'libphonenumber-js/max'
import { fillForm } from '../core/fill'
import type { Pair } from '../core/storage'

export function usePopupActions() {
  const message = ref('')
  let timer: ReturnType<typeof setTimeout>

  function notify(text: string) {
    clearTimeout(timer)
    message.value = text
    timer = setTimeout(() => (message.value = ''), 4500)
  }

  onUnmounted(() => clearTimeout(timer))

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      notify('Скопировано')
    } catch {
      notify('Нет доступа к буферу обмена')
    }
  }

  async function fill(pair: Pair) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (tab?.id === undefined) throw Error()
      const national = String(parsePhoneNumberFromString(pair.phone)?.nationalNumber || pair.phone)
      const [out] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: fillForm,
        args: [pair.phone, pair.doc, pair.code, national],
      })
      const result = out?.result
      if (!result) throw Error()
      const labels = {
        missing: 'поле не найдено',
        ambiguous: 'выберите поле на странице',
        occupied: 'уже есть данные',
        length: 'не подходит длина',
        rejected: 'форма отклонила значение',
        same: 'без изменений',
        filled: 'готово',
      }
      notify(
        result.changed === 2
          ? 'Оба поля заполнены'
          : 'Телефон — ' + labels[result.phone] + '. Документ — ' + labels[result.doc] + '.',
      )
    } catch {
      notify('На этой странице заполнение недоступно')
    }
  }

  return { message, notify, copy, fill }
}
