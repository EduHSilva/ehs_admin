<script setup lang="ts">
import { onMounted } from 'vue'
import { useDarkModeStore } from '~/src/stores/darkMode'

const darkModeStore = useDarkModeStore()
const appBase = useRuntimeConfig().app.baseURL

onMounted(() => darkModeStore.init())

const description = 'Painel administrativo da EHS Solutions: usuários, empresas, e-mails e integrações.'

useHead({
  titleTemplate: (title) => (title ? `${title} · Admin` : 'Admin — Painel da EHS Solutions'),
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    { name: 'description', content: description },
    { name: 'theme-color', content: '#4F46E5' },
  ],
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: `${appBase}favicon.svg` },
    { rel: 'icon', href: `${appBase}favicon.ico`, sizes: '32x32' },
    { rel: 'apple-touch-icon', href: `${appBase}apple-touch-icon.png` },
  ],
  htmlAttrs: { lang: 'pt-BR' },
})

useSeoMeta({
  ogTitle: 'Admin — Painel da EHS Solutions',
  ogDescription: description,
})
</script>

<template>
  <NuxtPage />
</template>
