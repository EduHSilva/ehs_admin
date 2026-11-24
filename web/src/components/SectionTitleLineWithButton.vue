<script setup>
import { useSlots, computed } from 'vue'
import BaseIcon from '../components/BaseIcon.vue'
import IconRounded from '../components/IconRounded.vue'

defineProps({
  icon: String,
  title: {
    type: String,
    required: true,
  },
  main: Boolean,
})

const hasSlot = computed(() => useSlots().default)
</script>

<template>
  <section
    class="mb-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
    :class="{ 'pt-2': !main }"
  >
    <div
      class="flex min-w-0 flex-1 items-center justify-start gap-3"
      :class="{ 'border-b border-line pb-4': main }"
    >
      <IconRounded v-if="icon && main" :icon="icon" color="info" class="shrink-0" bg />
      <BaseIcon v-else-if="icon" :path="icon" class="mr-1 shrink-0 text-accent" size="20" />
      <h1
        class="min-w-0 leading-tight break-words"
        :class="main ? 'page-title' : 'font-display text-xl font-semibold tracking-[-0.02em]'"
      >
        {{ title }}
      </h1>
    </div>
    <div v-if="hasSlot" class="flex flex-wrap items-center gap-2">
      <slot />
    </div>
  </section>
</template>
