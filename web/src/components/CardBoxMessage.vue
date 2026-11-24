<script setup>
defineProps({
  isSmall: Boolean,
})
</script>

<template>
  <div
    class="text-ink-soft last:mb-0"
    :class="isSmall ? 'mb-3 text-sm' : 'mb-6'"
  >
    <slot />
  </div>
</template>
