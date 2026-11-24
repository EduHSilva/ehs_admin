<script setup>
import { computed, useSlots } from 'vue'

defineProps({
  label: String,
  labelFor: String,
  help: String,
  error: String,
})

const slots = useSlots()

const wrapperClass = computed(() => {
  const base = []
  const slotsLength = slots.default().length

  if (slotsLength > 1) {
    base.push('grid grid-cols-1 gap-3')
  }

  if (slotsLength === 2) {
    base.push('md:grid-cols-2')
  }

  return base
})
</script>

<template>
  <div class="mb-6 last:mb-0">
    <label
      v-if="label"
      :for="labelFor"
      class="mb-2 block text-sm font-semibold text-ink"
      :class="{ 'text-bad': !!error }"
      >{{ label }}</label
    >
    <div :class="wrapperClass">
      <slot />
    </div>
    <div
      v-if="help || error"
      class="mt-1.5 text-xs"
      :class="error ? 'text-bad' : 'text-ink-soft'"
    >
      {{ error ?? help }}
    </div>
  </div>
</template>
