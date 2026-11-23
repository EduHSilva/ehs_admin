<script setup>
import { mdiCog } from '@mdi/js'
import { useSlots, computed } from 'vue'
import BaseIcon from '../components/BaseIcon.vue'
import BaseButton from '../components/BaseButton.vue'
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
    :class="{ 'pt-6': !main }"
    class="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
  >
    <div class="flex min-w-0 flex-1 items-center justify-start">
      <IconRounded v-if="icon && main" :icon="icon" color="light" class="mr-3 shrink-0" bg />
      <BaseIcon v-else-if="icon" :path="icon" class="mr-2 shrink-0" size="20" />
      <h1 :class="main ? 'text-3xl' : 'text-2xl'" class="min-w-0 leading-tight break-words">
        {{ title }}
      </h1>
    </div>
    <div v-if="hasSlot" class="flex flex-wrap items-center gap-2">
      <slot />
    </div>
    <BaseButton v-else :icon="mdiCog" color="whiteDark" />
  </section>
</template>
