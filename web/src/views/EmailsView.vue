<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  mdiAccountMultiple,
  mdiAlertCircleOutline,
  mdiEmailAlertOutline,
  mdiEmailCheckOutline,
  mdiEmailOutline,
  mdiRefresh,
} from '@mdi/js'
import SectionMain from '../components/SectionMain.vue'
import SectionTitleLineWithButton from '../components/SectionTitleLineWithButton.vue'
import LayoutAuthenticated from '../layouts/LayoutAuthenticated.vue'
import CardBox from '../components/CardBox.vue'
import CardBoxWidget from '../components/CardBoxWidget.vue'
import NotificationBar from '../components/NotificationBar.vue'
import BaseButton from '../components/BaseButton.vue'
import BaseButtons from '../components/BaseButtons.vue'
import { clientsStore } from '../stores/clientsStore'

const STATUS_LABELS = {
  SENT: 'Enviado',
  ERROR: 'Erro',
}

const store = clientsStore()
const refreshing = ref(false)
const currentPage = ref(0)
const pageSize = ref(10)

const stats = computed(() => store.emailStats)
const numPages = computed(() =>
  Math.max(1, Math.ceil(store.emailsMeta.total / (store.emailsMeta.size || pageSize.value))),
)

async function loadEmails() {
  await store.fetchEmails({ page: currentPage.value, size: pageSize.value })
}

async function load() {
  refreshing.value = true
  await Promise.all([store.fetchEmailStats(), loadEmails()])
  refreshing.value = false
}

let timer
onMounted(() => {
  load()
  timer = setInterval(() => store.fetchEmailStats(), 10000)
})
onUnmounted(() => clearInterval(timer))

watch(currentPage, () => loadEmails())

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('pt-BR')
}

function statusLabel(status) {
  return STATUS_LABELS[status] ?? status ?? '—'
}

function statusClass(status) {
  if (status === 'SENT') {
    return 'border-ok/30 bg-ok-soft text-ok'
  }
  if (status === 'ERROR') {
    return 'border-bad/25 bg-bad-soft text-bad'
  }
  return 'border-line bg-paper-2 text-ink-soft'
}
</script>

<template>
  <LayoutAuthenticated>
    <SectionMain>
      <SectionTitleLineWithButton :icon="mdiEmailOutline" title="E-mails" main>
        <BaseButton
          :icon="mdiRefresh"
          color="whiteDark"
          small
          :disabled="refreshing"
          @click="load"
        />
      </SectionTitleLineWithButton>

      <NotificationBar v-if="store.error" color="danger" :icon="mdiAlertCircleOutline">
        {{ store.error }}
      </NotificationBar>

      <div class="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <CardBoxWidget
          :icon="mdiEmailOutline"
          :number="stats?.readyMessages ?? 0"
          label="Na fila"
        />
        <CardBoxWidget
          :icon="mdiAccountMultiple"
          :number="stats?.consumers ?? 0"
          label="Consumidores"
        />
        <CardBoxWidget
          :icon="mdiEmailCheckOutline"
          :number="stats?.sent ?? 0"
          label="Enviados"
        />
        <CardBoxWidget
          :icon="mdiEmailAlertOutline"
          :number="stats?.errors ?? 0"
          label="Erros"
        />
      </div>

      <CardBox>
        <h3 class="mb-4 font-display text-base font-semibold tracking-[-0.02em]">
          Fila de e-mails
        </h3>
        <dl class="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-ink-faint">Fila</dt>
            <dd class="font-medium">{{ stats?.queue ?? '—' }}</dd>
          </div>
          <div>
            <dt class="text-ink-faint">Última atualização</dt>
            <dd class="font-medium">{{ refreshing ? 'Atualizando...' : 'Automática a cada 10 segundos' }}</dd>
          </div>
          <div>
            <dt class="text-ink-faint">Último erro em</dt>
            <dd class="font-medium">{{ formatDateTime(stats?.lastErrorAt) }}</dd>
          </div>
          <div>
            <dt class="text-ink-faint">Destinatário do último erro</dt>
            <dd class="font-medium">{{ stats?.lastErrorTo || '—' }}</dd>
          </div>
        </dl>
      </CardBox>

      <SectionTitleLineWithButton title="Histórico" />

      <CardBox has-table>
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Destinatário</th>
              <th>Assunto</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="email in store.emails" :key="email.id">
              <td class="whitespace-nowrap" data-label="Data">{{ formatDateTime(email.sentDate) }}</td>
              <td data-label="Destinatário">{{ email.emailTo || '—' }}</td>
              <td data-label="Assunto">{{ email.subject || '—' }}</td>
              <td data-label="Status">
                <span class="tag" :class="statusClass(email.status)">
                  {{ statusLabel(email.status) }}
                </span>
              </td>
            </tr>
            <tr v-if="!store.emails.length">
              <td colspan="4" class="py-8 text-center text-ink-soft">Nenhum e-mail registrado.</td>
            </tr>
          </tbody>
        </table>
        <div class="border-t border-line p-3 lg:px-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <BaseButtons>
              <BaseButton
                color="whiteDark"
                label="Anterior"
                small
                :disabled="currentPage === 0 || store.isLoading"
                @click="currentPage -= 1"
              />
              <BaseButton
                color="whiteDark"
                label="Próxima"
                small
                :disabled="currentPage + 1 >= numPages || store.isLoading"
                @click="currentPage += 1"
              />
            </BaseButtons>
            <small>
              Página {{ currentPage + 1 }} de {{ numPages }} · {{ store.emailsMeta.total }} registro(s)
            </small>
          </div>
        </div>
      </CardBox>
    </SectionMain>
  </LayoutAuthenticated>
</template>
