<script setup lang="ts">
import { Bookmark } from '@lucide/vue'
defineProps<{ active: boolean }>()
</script>

<template>
  <button :title="active ? 'Убрать из избранного' : 'В избранное'">
    <Bookmark :fill="active ? 'currentColor' : 'none'" />
  </button>
</template>
