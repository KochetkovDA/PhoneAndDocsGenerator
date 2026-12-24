<script setup lang="ts">
import { ArrowLeft, Bookmark, Clock3, Settings } from '@lucide/vue'

const screen = ref<'Главная' | 'История' | 'Избранное' | 'Настройки'>('Главная')

const { theme, visible, orderedCountries } = useSettings()
const { message, notify, copy, fill } = usePopupActions()
const {
  current,
  rows,
  generate,
  updateNote,
  toggleFavorite,
  importHistory,
  clearHistory,
  exportHistory,
} = usePairs(visible, notify)

watch(screen, () => window.scrollTo(0, 0))
</script>

<template>
  <main :class="theme">
    <header v-if="screen === 'Главная'">
      <button @click="screen = 'История'">
        <Clock3 />
        История
      </button>
      <button @click="screen = 'Избранное'">
        <Bookmark />
        Избранное
      </button>
      <button
        title="Настройки"
        @click="screen = 'Настройки'"
      >
        <Settings />
      </button>
    </header>
    <header v-else>
      <button
        title="Назад"
        @click="screen = 'Главная'"
      >
        <ArrowLeft />
        {{ screen }}
      </button>
    </header>

    <SettingsPanel
      v-if="screen === 'Настройки'"
      v-model:theme="theme"
      v-model:visible="visible"
      @backup="exportHistory"
      @restore="importHistory"
      @clear="clearHistory"
    />
    <HistoryPanel
      v-else-if="screen === 'История' || screen === 'Избранное'"
      :rows="rows"
      :favorites-only="screen === 'Избранное'"
      @favorite="toggleFavorite"
      @note="updateNote"
      @copy="copy"
      @fill="fill"
    />
    <GeneratorPanel
      v-else-if="current"
      :current="current"
      :visible="orderedCountries"
      @generate="generate"
      @favorite="toggleFavorite"
      @copy="copy"
      @fill="fill"
    />
    <div
      v-if="message"
      role="status"
    >
      {{ message }}
    </div>
  </main>
</template>
