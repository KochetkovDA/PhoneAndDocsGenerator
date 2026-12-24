<script setup lang="ts">
import { Shuffle, WandSparkles } from '@lucide/vue'
import { countries, type Country } from '../core/countries'
import type { Pair } from '../core/storage'
import { flags } from '../flags'

defineProps<{ current: Pair; visible: Country[] }>()
defineEmits<{
  generate: [code: Country, field?: 'phone' | 'doc']
  favorite: [pair: Pair]
  copy: [value: string]
  fill: [pair: Pair]
}>()
</script>

<template>
  <nav>
    <button
      v-for="code in visible"
      :key="code"
      :title="countries[code].name"
      :aria-pressed="current.code === code"
      @click="current.code !== code && $emit('generate', code)"
    >
      <img
        :src="flags[code]"
        alt=""
      />
      {{ code }}
    </button>
  </nav>
  <PairFields
    :pair="current"
    editable
    @copy="$emit('copy', $event)"
    @refresh="$emit('generate', current.code, $event)"
  />
  <small v-if="current.code === 'KG'">ПИН · контрольная цифра не проверена</small>
  <div class="actions">
    <button @click="$emit('generate', current.code)">
      <Shuffle />
      Новая пара
    </button>
    <FavoriteButton
      :active="current.favorite"
      @click="$emit('favorite', current)"
    />
    <button
      class="primary"
      @click="$emit('fill', current)"
    >
      <WandSparkles />
      Заполнить
    </button>
  </div>
</template>

<style lang="scss">
nav {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: var(--soft);
  padding: 8px;
  border-radius: 14px;
  gap: 5px;
  margin-bottom: 10px;
  button {
    font-weight: 600;
    height: 36px;
  }
  [aria-pressed='true'] {
    background: var(--active);
    color: #17162a;
  }
}

.actions {
  display: grid;
  grid-template-columns: 1fr 50px;
  gap: 10px;
  margin-top: 14px;
  button {
    height: 48px;
    background: var(--button);
    font-size: 17px;
    font-weight: 600;
    svg {
      width: 21px;
      height: 21px;
    }
  }
  .primary {
    grid-column: span 2;
    color: var(--contrast);
    background: var(--accent);
    height: 54px;
    font-size: 19px;
  }
}
</style>
