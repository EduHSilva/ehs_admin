<script setup>
import { mdiCog } from '@mdi/js'
import CardBox from '../components/CardBox.vue'
import NumberDynamic from '../components/NumberDynamic.vue'
import BaseIcon from '../components/BaseIcon.vue'
import BaseLevel from '../components/BaseLevel.vue'
import PillTagTrend from '../components/PillTagTrend.vue'
import BaseButton from '../components/BaseButton.vue'

defineProps({
  number: {
    type: Number,
    default: 0,
  },
  icon: String,
  prefix: String,
  suffix: String,
  label: String,
  color: String,
  trend: String,
  trendType: String,
})
</script>

<template>
  <CardBox>
    <BaseLevel v-if="trend" class="mb-3" mobile>
      <PillTagTrend :trend="trend" :trend-type="trendType" small />
      <BaseButton :icon="mdiCog" icon-w="w-4" icon-h="h-4" color="lightDark" small />
    </BaseLevel>
    <BaseLevel mobile>
      <div class="min-w-0">
        <h3 class="eyebrow leading-tight">{{ label }}</h3>
        <h1
          class="mt-1.5 font-display text-[2rem] leading-none font-semibold tracking-[-0.025em] tabular-nums"
        >
          <NumberDynamic :value="number" :prefix="prefix" :suffix="suffix" />
        </h1>
      </div>
      <span
        v-if="icon"
        class="grid size-11 shrink-0 place-items-center rounded-sm bg-accent-soft text-accent"
      >
        <BaseIcon :path="icon" size="22" w="w-6" h="h-6" />
      </span>
    </BaseLevel>
  </CardBox>
</template>
