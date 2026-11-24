<script setup>
import { computed } from 'vue'
import { NuxtLink } from '#components'
import { getButtonColor } from '../colors'
import BaseIcon from '../components/BaseIcon.vue'
import { useDarkModeStore } from '../stores/darkMode'

const props = defineProps({
  label: [String, Number],
  icon: String,
  iconSize: [String, Number],
  href: String,
  target: String,
  to: [String, Object],
  type: String,
  color: {
    type: String,
    default: 'white',
  },
  as: String,
  small: Boolean,
  outline: Boolean,
  active: Boolean,
  disabled: Boolean,
  roundedFull: Boolean,
})

const is = computed(() => {
  if (props.as) {
    return props.as
  }

  if (props.to) {
    return NuxtLink
  }

  if (props.href) {
    return 'a'
  }

  return 'button'
})

const computedType = computed(() => {
  if (is.value === 'button') {
    return props.type ?? 'button'
  }

  return null
})

const labelClass = computed(() => (props.small && props.icon ? 'px-1' : 'px-2'))

const componentClass = computed(() => {
  const base = [
    'inline-flex',
    'justify-center',
    'items-center',
    'whitespace-nowrap',
    'focus:outline-hidden',
    useDarkModeStore().isInProgress ? '' : 'transition-colors',
    'focus:ring-3',
    'focus:outline-hidden',
    'border',
    'text-[13px]',
    'font-semibold',
    props.disabled ? 'cursor-not-allowed' : 'cursor-pointer',
    props.roundedFull ? 'rounded-full' : 'rounded-sm',
    getButtonColor(props.color, props.outline, !props.disabled, props.active),
  ]

  if (!props.label && props.icon) {
    base.push('h-10 w-10 p-0')
  } else if (props.small) {
    base.push('h-9 px-3 text-[12.5px]')
  } else {
    base.push('h-10 px-4')
  }

  if (props.disabled) {
    base.push(props.outline ? 'opacity-50' : 'opacity-70')
  }

  return base
})
</script>

<template>
  <component
    :is="is"
    :class="componentClass"
    :href="href"
    :type="computedType"
    :to="to"
    :target="target"
    :disabled="disabled"
  >
    <BaseIcon v-if="icon" :path="icon" :size="iconSize" />
    <span v-if="label" :class="labelClass">{{ label }}</span>
  </component>
</template>
