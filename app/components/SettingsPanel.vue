<script setup lang="ts">
import { Download, Upload, Trash2 } from '@lucide/vue'
import { codes, countries, type Country } from '../core/countries'
import { flags } from '../flags'
import type { Theme } from '../composables/useSettings'

const theme = defineModel<Theme>('theme', { required: true })
const visible = defineModel<Country[]>('visible', { required: true })
const emit = defineEmits<{ backup: []; restore: [file: File]; clear: [] }>()
const uploader = ref<HTMLInputElement>()

function importFile() {
  const input = uploader.value
  const file = input?.files?.[0]
  if (!input || !file) return
  emit('restore', file)
  input.value = ''
}
</script>

<template>
  <section>
    <label>
      Тема
      <select v-model="theme">
        <option value="auto">Системная</option>
        <option value="light">Светлая</option>
        <option value="dark">Тёмная</option>
      </select>
    </label>
    <h3>Страны на главном экране</h3>
    <label
      v-for="c in codes"
      :key="c"
    >
      <img
        :src="flags[c]"
        alt=""
      />
      {{ countries[c].name }}
      <input
        v-model="visible"
        type="checkbox"
        :value="c"
        :disabled="visible.length === 1 && visible.includes(c)"
      />
    </label>
    <div class="tools">
      <button @click="$emit('backup')">
        <Download />
        Экспорт
      </button>
      <button @click="uploader?.click()">
        <Upload />
        Импорт
      </button>
      <input
        ref="uploader"
        hidden
        type="file"
        accept=".json"
        @change="importFile"
      />
    </div>
    <button @click="$emit('clear')">
      <Trash2 />
      Очистить историю
    </button>
    <small>
      Тестовые данные. Без сверки с реестрами. Для ПИН Кыргызстана проверяется только формат.
    </small>
  </section>
</template>

<style lang="scss">
.tools {
  margin: 12px 0;
  button {
    background: var(--button);
    flex: 1;
  }
}
</style>
