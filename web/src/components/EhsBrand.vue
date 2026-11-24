<script setup>
import { mdiTuneVariant } from '@mdi/js'
import BaseIcon from './BaseIcon.vue'

defineProps({
  compact: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <span class="inline-flex items-center gap-2.5">
    <span
      class="brand-tile grid size-8 shrink-0 place-items-center rounded-sm"
      aria-hidden="true"
    >
      <BaseIcon :path="mdiTuneVariant" size="18" />
    </span>
    <span v-if="!compact" class="font-display text-xl font-semibold tracking-[-0.01em] text-rail-ink"
      >EHS <b class="font-bold text-rail-accent">Admin</b></span
    >
  </span>
</template>
