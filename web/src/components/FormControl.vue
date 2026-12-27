<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import FormControlIcon from '../components/FormControlIcon.vue'

const props = defineProps({
  name: String,
  id: String,
  autocomplete: String,
  maxlength: String,
  placeholder: String,
  inputmode: String,
  icon: String,
  options: Array,
  type: {
    type: String,
    default: 'text',
  },
  modelValue: {
    type: [String, Number, Boolean, Array, Object],
    default: '',
  },
  required: Boolean,
  invalid: Boolean,
  borderless: Boolean,
  transparent: Boolean,
  ctrlKFocus: Boolean,
})

const emit = defineEmits(['update:modelValue', 'setRef'])

const computedValue = computed({
  get: () => props.modelValue,
  set: (value) => {
    emit('update:modelValue', value)
  },
})

const inputElClass = computed(() => {
  const base = [
    'px-3 text-sm max-w-full w-full rounded-sm text-ink transition-[border-color,box-shadow,background-color]',
    'placeholder:text-ink-faint',
    'focus:border-accent focus:ring-3 focus:ring-accent/20 focus:outline-hidden',
    computedType.value === 'textarea' ? 'py-2.5' : 'h-10',
    props.borderless ? 'border-0' : 'border border-line-strong',
    props.transparent ? 'bg-transparent' : 'bg-card',
  ]

  if (props.icon) {
    base.push('pl-10')
  }

  if (props.invalid) {
    base.push('border-bad focus:border-bad focus:ring-bad/20')
  }

  return base
})

const computedType = computed(() => (props.options ? 'select' : props.type))

const controlIconH = computed(() => (props.type === 'textarea' ? 'h-10' : 'h-10'))


const selectEl = ref(null)

const textareaEl = ref(null)

const inputEl = ref(null)

onMounted(() => {
  if (selectEl.value) {
    emit('setRef', selectEl.value)
  } else if (textareaEl.value) {
    emit('setRef', textareaEl.value)
  } else {
    emit('setRef', inputEl.value)
  }
})

if (props.ctrlKFocus) {
  const fieldFocusHook = (e) => {
    if (e.ctrlKey && e.key === 'k') {
      e.preventDefault()
      inputEl.value.focus()
    } else if (e.key === 'Escape') {
      inputEl.value.blur()
    }
  }

  onMounted(() => {
    // if (!mainStore.isFieldFocusRegistered) {
    //   window.addEventListener('keydown', fieldFocusHook)
    //   // mainStore.isFieldFocusRegistered = true
    // } else {
    //   // console.error('Duplicate field focus event')
    // }
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', fieldFocusHook)
    // mainStore.isFieldFocusRegistered = false
  })
}
</script>

<template>
  <div class="relative">
    <select
      v-if="computedType === 'select'"
      :id="id"
      v-model="computedValue"
      :name="name"
      :class="inputElClass"
    >
      <option v-for="option in options" :key="option.id ?? option" :value="option">
        {{ option.label ?? option }}
      </option>
    </select>
    <textarea
      v-else-if="computedType === 'textarea'"
      :id="id"
      v-model="computedValue"
      :class="inputElClass"
      :name="name"
      :maxlength="maxlength"
      :placeholder="placeholder"
      :required="required"
    />
    <input
      v-else
      :id="id"
      ref="inputEl"
      v-model="computedValue"
      :name="name"
      :maxlength="maxlength"
      :inputmode="inputmode"
      :autocomplete="autocomplete"
      :required="required"
      :placeholder="placeholder"
      :type="computedType"
      :class="inputElClass"
    />
    <FormControlIcon v-if="icon" :icon="icon" :h="controlIconH" />
  </div>
</template>
