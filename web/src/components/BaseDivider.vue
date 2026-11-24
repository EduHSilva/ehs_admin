<script setup>
const props = defineProps({
  navBar: Boolean,
})
</script>

<template>
  <hr
    :class="
      props.navBar
        ? 'hidden lg:my-0.5 lg:block lg:border-line'
        : '-mx-6 my-6 border-line'
    "
    class="border-t"
  />
</template>
