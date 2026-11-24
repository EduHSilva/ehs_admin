<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <div class="mb-3 flex items-center justify-between">
    <h1 class="font-display text-xl font-semibold tracking-[-0.02em]">
      {{ title }}
    </h1>
    <slot />
  </div>
</template>
