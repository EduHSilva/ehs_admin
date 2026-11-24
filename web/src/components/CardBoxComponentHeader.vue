<script setup>
import BaseIcon from '../components/BaseIcon.vue'

defineProps({
  title: {
    type: String,
    required: true,
  },
  icon: String,
  buttonIcon: String,
})

const emit = defineEmits(['button-click'])

const buttonClick = (event) => {
  emit('button-click', event)
}
</script>

<template>
  <header class="flex items-stretch border-b border-line">
    <div
      class="flex grow items-center py-3 font-display text-base font-semibold tracking-[-0.01em]"
      :class="[icon ? 'px-4' : 'px-6']"
    >
      <BaseIcon v-if="icon" :path="icon" class="mr-3 text-accent" />
      {{ title }}
    </div>
    <button
      v-if="buttonIcon"
      class="flex items-center justify-center p-2 text-ink-soft focus:ring-3 focus:ring-accent/25"
      @click="buttonClick"
    >
      <BaseIcon :path="buttonIcon" />
    </button>
  </header>
</template>
