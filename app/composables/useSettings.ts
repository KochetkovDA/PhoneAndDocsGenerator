import { codes, type Country } from '../core/countries'

export type Theme = 'auto' | 'light' | 'dark'

export function useSettings() {
  const storedTheme = localStorage.getItem('theme')
  const theme = ref<Theme>(storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'auto')
  const hidden = localStorage.getItem('hiddenCodes')?.split(',') ?? []
  const visible = ref<Country[]>(codes.filter((code) => !hidden.includes(code)))
  if (!visible.value.length) visible.value = [...codes]
  const orderedCountries = computed(() => codes.filter((code) => visible.value.includes(code)))

  watch(theme, (value) => localStorage.setItem('theme', value))
  watch(visible, (list) =>
    localStorage.setItem('hiddenCodes', codes.filter((code) => !list.includes(code)).join(',')),
  )

  return { theme, visible, orderedCountries }
}
