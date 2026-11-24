<script setup>
import { computed } from 'vue'
import { colorsBgLight, colorsOutline } from '../colors'
import PillTagPlain from '../components/PillTagPlain.vue'

const props = defineProps({
  label: {
    type: String,
    required: true,
  },
  color: {
    type: String,
    required: true,
  },
  icon: String,
  small: Boolean,
  outline: Boolean,
})

/*
  Neutro por padrão: só exceção (success/danger/warning) e a categoria
  (info = accent) recebem cor; qualquer outro tom cai no neutro.
*/
const TINTED = ['success', 'danger', 'warning', 'info']

const componentClass = computed(() => {
  const small = props.small ? 'py-0.5 px-2.5' : 'py-1 px-3'

  if (!TINTED.includes(props.color)) {
    return [small, 'border-line bg-paper-2 text-ink-soft']
  }

  return [small, props.outline ? colorsOutline[props.color] : colorsBgLight[props.color]]
})
</script>

<template>
  <PillTagPlain
    class="rounded-full border"
    :class="componentClass"
    :icon="icon"
    :label="label"
    :small="small"
  />
</template>
