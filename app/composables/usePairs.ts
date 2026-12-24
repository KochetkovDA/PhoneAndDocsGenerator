import type { Ref } from 'vue'
import { phone, documentNumber } from '../core/generate'
import type { Country } from '../core/countries'
import { listPairs, putPair, removeUnmarked, backup, restore, type Pair } from '../core/storage'

export function usePairs(visible: Ref<Country[]>, notify: (text: string) => void) {
  const rows = ref<Pair[]>([])
  const current = computed(() => rows.value.find((r) => visible.value.includes(r.code)))

  function ensureCurrent() {
    const first = visible.value[0]
    if (!current.value && first) generate(first)
  }

  async function load() {
    rows.value = await listPairs()
    ensureCurrent()
  }

  onMounted(async () => {
    try {
      await load()
    } catch {
      notify('Не удалось открыть историю')
    }
  })
  watch(visible, ensureCurrent)

  async function save(row: Pair) {
    try {
      await putPair(row)
    } catch {
      notify('Не удалось записать данные')
    }
  }

  function generate(code: Country, field?: 'phone' | 'doc') {
    const prev = current.value
    const row: Pair = {
      id: crypto.randomUUID(),
      created: Date.now(),
      code,
      favorite: false,
      note: '',
      phone: field === 'doc' && prev ? prev.phone : phone(code),
      doc: field === 'phone' && prev ? prev.doc : documentNumber(code),
    }
    rows.value.unshift(row)
    void save(row)
  }

  function updateNote(row: Pair, note: string) {
    row.note = note
    void save(row)
  }

  function toggleFavorite(row: Pair) {
    row.favorite = !row.favorite
    void save(row)
    notify(row.favorite ? 'Добавлено в избранное' : 'Удалено из избранного')
  }

  async function importHistory(file: File) {
    try {
      await restore(file)
      await load()
      notify('История восстановлена')
    } catch {
      notify('Не удалось импортировать файл')
    }
  }

  async function clearHistory() {
    if (!confirm('Удалить все записи, кроме избранных?')) return
    try {
      await removeUnmarked(rows.value)
      await load()
    } catch {
      notify('Не удалось очистить историю')
    }
  }

  return {
    current,
    rows,
    generate,
    updateNote,
    toggleFavorite,
    importHistory,
    clearHistory,
    exportHistory: () => backup(rows.value),
  }
}
