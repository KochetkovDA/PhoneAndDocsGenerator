<script setup lang="ts">
import { WandSparkles } from '@lucide/vue'
import { countries } from '../core/countries'
import type { Pair } from '../core/storage'
import { flags } from '../flags'

const props = defineProps<{ rows: Pair[]; favoritesOnly: boolean }>()
const emit = defineEmits<{
  favorite: [pair: Pair]
  fill: [pair: Pair]
  copy: [value: string]
  note: [pair: Pair, note: string]
}>()
const pageSize = 30
const search = ref('')
const limit = ref(pageSize)
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' })

const matches = computed(() => {
  const query = search.value.toLowerCase().trim()
  return props.rows.filter((pair) => {
    if (props.favoritesOnly && !pair.favorite) return false
    return [countries[pair.code].name, pair.doc, pair.phone, pair.note].some((value) =>
      value.toLowerCase().includes(query),
    )
  })
})

function updateNote(pair: Pair, event: Event) {
  emit('note', pair, (event.target as HTMLTextAreaElement).value)
}
</script>

<template>
  <section>
    <input
      v-model="search"
      type="search"
      placeholder="Страна, номер или комментарий"
    />
    <p v-if="!matches.length">{{ search ? 'Ничего не найдено' : 'Здесь пока нет записей' }}</p>
    <article
      v-for="pair in matches.slice(0, limit)"
      :key="pair.id"
    >
      <div class="summary">
        <img
          :src="flags[pair.code]"
          alt=""
        />
        {{ countries[pair.code].documentLabel }}
        <small>{{ dateFormat.format(pair.created) }}</small>
        <FavoriteButton
          :active="pair.favorite"
          @click="emit('favorite', pair)"
        />
      </div>
      <PairFields
        :pair="pair"
        @copy="emit('copy', $event)"
      />
      <textarea
        :value="pair.note"
        rows="2"
        maxlength="2000"
        placeholder="Добавить комментарий"
        @input="updateNote(pair, $event)"
      />
      <button @click="emit('fill', pair)">
        <WandSparkles />
        Заполнить
      </button>
    </article>
    <button
      v-if="matches.length > limit"
      @click="limit += pageSize"
    >
      Показать ещё
    </button>
  </section>
</template>

<style lang="scss">
article {
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 10px;
  margin-top: 12px;
  .summary {
    font-weight: 600;
    small {
      margin-left: auto;
      font-weight: 400;
    }
  }
  .field {
    padding: 3px 0;
  }
  .value strong {
    font-size: 16px;
  }
  textarea {
    margin-top: 5px;
  }
}
</style>
