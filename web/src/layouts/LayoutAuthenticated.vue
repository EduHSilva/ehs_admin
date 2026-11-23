<script setup>
import { mdiForwardburger, mdiBackburger, mdiMenu, mdiMagnify } from '@mdi/js'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { menuAsideMain, menuAsideBottom } from '../menuAside'
import menuNavBar from '../menuNavBar'
import { useDarkModeStore } from '../stores/darkMode'
import { signOut } from '../services/auth'
import BaseIcon from '../components/BaseIcon.vue'
import FormControl from '../components/FormControl.vue'
import NavBar from '../components/NavBar.vue'
import NavBarItemPlain from '../components/NavBarItemPlain.vue'
import AsideMenu from '../components/AsideMenu.vue'

const layoutAsidePadding = 'lg:pl-60'

const darkModeStore = useDarkModeStore()

const router = useRouter()

const isAsideMobileExpanded = ref(false)
const isAsideLgActive = ref(true)
// Em telas pequenas a busca fica recolhida em um botão para o header caber.
const isSearchExpanded = ref(false)

watch(() => router.currentRoute.value.fullPath, () => {
  isAsideMobileExpanded.value = false
  isSearchExpanded.value = false
})

// Mesmo breakpoint do menu lateral (`lg`): abaixo dele o menu é um drawer.
const isDesktop = ref(true)
let desktopMedia = null
const syncDesktop = (event) => {
  isDesktop.value = event.matches
  if (event.matches) {
    isAsideMobileExpanded.value = false
  }
}

onMounted(() => {
  desktopMedia = window.matchMedia('(min-width: 64rem)')
  syncDesktop(desktopMedia)
  desktopMedia.addEventListener('change', syncDesktop)
})

onBeforeUnmount(() => {
  desktopMedia?.removeEventListener('change', syncDesktop)
})

const mobileDrawerClass = computed(() => ({
  'ml-60 lg:ml-0': isAsideMobileExpanded.value,
}))

const menuClick = (event, item) => {
  if (item.isToggleLightDark) {
    darkModeStore.set(null, true)
  }

  if (item.isLogout) {
    signOut()
    router.replace('/login')
  }
}
</script>

<template>
  <div :class="{ 'overflow-x-hidden lg:overflow-visible': isAsideMobileExpanded }">
    <div
      :class="[isAsideLgActive ? layoutAsidePadding : '', mobileDrawerClass]"
      class="min-h-screen w-full bg-zinc-50 pt-14 transition-(--transition-position) lg:w-auto dark:bg-zinc-800 dark:text-zinc-100"
    >
      <NavBar
        :menu="menuNavBar"
        :class="[isAsideLgActive ? layoutAsidePadding : '', mobileDrawerClass]"
        @menu-click="menuClick"
      >
        <NavBarItemPlain
          display="flex shrink-0 lg:hidden"
          @click.prevent="isAsideMobileExpanded = !isAsideMobileExpanded"
        >
          <BaseIcon :path="isAsideMobileExpanded ? mdiBackburger : mdiForwardburger" size="24" />
        </NavBarItemPlain>
        <NavBarItemPlain display="hidden shrink-0 lg:flex" @click.prevent="isAsideLgActive = !isAsideLgActive">
          <BaseIcon :path="mdiMenu" size="24" />
        </NavBarItemPlain>
        <NavBarItemPlain display="hidden min-w-0 flex-1 md:flex" use-margin>
          <FormControl placeholder="Search (ctrl+k)" ctrl-k-focus transparent borderless />
        </NavBarItemPlain>
        <NavBarItemPlain display="flex shrink-0 md:hidden" @click.prevent="isSearchExpanded = !isSearchExpanded">
          <BaseIcon :path="mdiMagnify" size="24" />
        </NavBarItemPlain>
      </NavBar>
      <div
        v-if="isSearchExpanded && !isDesktop"
        class="fixed inset-x-0 top-14 z-30 border-b border-zinc-200 bg-zinc-50 p-2 md:hidden dark:border-zinc-700 dark:bg-zinc-800"
      >
        <FormControl placeholder="Search (ctrl+k)" ctrl-k-focus transparent borderless />
      </div>
      <AsideMenu
        :is-aside-mobile-expanded="isAsideMobileExpanded"
        :is-aside-lg-active="isAsideLgActive"
        :menu="menuAsideMain"
        :menu-bottom="menuAsideBottom"
        @menu-click="menuClick"
        @aside-lg-close-click="isAsideLgActive = false"
      />
      <slot />
    </div>
  </div>
</template>
