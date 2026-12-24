<script setup lang="ts">
import { Copy, RefreshCw } from '@lucide/vue'
import { displayPhone } from '../core/generate'
import { countries } from '../core/countries'
import type { Pair } from '../core/storage'

const props = defineProps<{ pair: Pair; editable?: boolean }>()
defineEmits<{ refresh: [key: 'phone' | 'doc']; copy: [value: string] }>()

const fields = computed(() => [
  {
    key: 'phone' as const,
    label: 'Телефон',
    value: displayPhone(props.pair.phone),
  },
  {
    key: 'doc' as const,
    label: countries[props.pair.code].documentLabel,
    value:
      props.pair.code === 'RU' ? props.pair.doc.replace(/^(..)(..)/, '$1 $2 ') : props.pair.doc,
  },
])
</script>

<template>
  <div
    v-for="field in fields"
    :key="field.key"
    class="field"
  >
    <span v-if="editable">{{ field.label }}</span>
    <div class="value">
      <strong :class="{ small: field.value.length > 17 }">{{ field.value }}</strong>
      <button
        v-if="editable"
        :title="'Обновить — ' + field.label"
        @click="$emit('refresh', field.key)"
      >
        <RefreshCw />
      </button>
      <button
        :title="'Копировать — ' + field.label"
        @click="$emit('copy', pair[field.key])"
      >
        <Copy />
      </button>
    </div>
  </div>
</template>

<style lang="scss">
.field {
  padding: 7px 8px;
  & + .field {
    border-top: 1px solid var(--line);
  }
  span {
    display: block;
    color: var(--muted);
    font-size: 13px;
    font-weight: 500;
    margin-bottom: 3px;
  }
}
.value {
  height: 42px;
  gap: 1px;
  padding-right: 3px;
  strong {
    font-size: 20px;
    letter-spacing: 0.15px;
    font-weight: 500;
    margin-right: auto;
    font-variant-numeric: tabular-nums;
    &.small {
      font-size: 16px;
    }
  }
  button {
    color: var(--muted);
  }
}
</style>
