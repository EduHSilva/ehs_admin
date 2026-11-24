<script setup>
import { ref } from 'vue'
import { mdiClose, mdiDotsVertical } from '@mdi/js'
import { containerMaxW } from '../config'
import BaseIcon from '../components/BaseIcon.vue'
import NavBarMenuList from '../components/NavBarMenuList.vue'
import NavBarItemPlain from '../components/NavBarItemPlain.vue'

defineProps({
  menu: {
    type: Array,
    required: true,
  },
})

const emit = defineEmits(['menu-click'])

const menuClick = (event, item) => {
  emit('menu-click', event, item)
}

const isMenuNavBarActive = ref(false)
</script>

<template>
  <nav
    class="fixed inset-x-0 top-0 z-30 h-14 w-full border-b border-line bg-paper/90 backdrop-blur-sm transition-(--transition-position) lg:w-auto"
  >
    <div class="flex min-w-0 lg:items-stretch" :class="containerMaxW">
      <div class="flex h-14 min-w-0 flex-1 items-stretch">
        <slot />
      </div>
      <div class="flex h-14 flex-none items-stretch lg:hidden">
        <NavBarItemPlain @click.prevent="isMenuNavBarActive = !isMenuNavBarActive">
          <BaseIcon :path="isMenuNavBarActive ? mdiClose : mdiDotsVertical" size="24" />
        </NavBarItemPlain>
      </div>
      <div
        class="absolute top-14 inset-x-0 max-h-[calc(100dvh-(--spacing(14)))] max-w-full overflow-x-hidden overflow-y-auto border-b border-line bg-paper shadow-(--shadow-pop) lg:static lg:flex lg:w-auto lg:overflow-visible lg:border-0 lg:shadow-none"
        :class="[isMenuNavBarActive ? 'block' : 'hidden']"
      >
        <NavBarMenuList :menu="menu" @menu-click="menuClick" />
      </div>
    </div>
  </nav>
</template>
