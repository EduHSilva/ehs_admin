<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { mdiAlertCircleOutline, mdiCreditCardOutline, mdiRefresh } from '@mdi/js'
import SectionMain from '../components/SectionMain.vue'
import SectionTitleLineWithButton from '../components/SectionTitleLineWithButton.vue'
import LayoutAuthenticated from '../layouts/LayoutAuthenticated.vue'
import CardBox from '../components/CardBox.vue'
import NotificationBar from '../components/NotificationBar.vue'
import BaseButton from '../components/BaseButton.vue'
import BaseButtons from '../components/BaseButtons.vue'
import FormControl from '../components/FormControl.vue'
import SubscriptionModal from '../components/SubscriptionModal.vue'
import { subscriptionsStore } from '../stores/subscriptionsStore'
import {
  CYCLE_OPTIONS,
  PLAN_OPTIONS,
  STATUS_OPTIONS,
  cycleLabel,
  formatDateTime,
  planLabel,
  statusLabel,
  statusTagClass,
  userLabel,
} from '../utils/subscriptions'

const PAGE_SIZES = [20, 50, 100]

const route = useRoute()
const store = subscriptionsStore()

function queryValue(value) {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : ''
  return typeof value === 'string' ? value : ''
}

const userId = ref(queryValue(route.query.userId).trim())
const status = ref('')
const planCode = ref('')
const cycle = ref('')
const pageSize = ref(20)
const currentPage = ref(0)
const selected = ref(null)

const hasFilters = computed(
  () => Boolean(userId.value.trim() || status.value || planCode.value || cycle.value),
)
const numPages = computed(() =>
  Math.max(1, Math.ceil(store.meta.total / (store.meta.size || pageSize.value))),
)
const isModalOpen = computed({
  get: () => Boolean(selected.value),
  set: (value) => {
    if (!value) selected.value = null
  },
})
const emptyMessage = computed(() => {
  if (store.isLoading) return 'Carregando assinaturas...'
  if (store.error && !store.subscriptions.length) {
    return 'Não foi possível carregar as assinaturas.'
  }
  if (hasFilters.value) return 'Nenhuma assinatura encontrada para os filtros informados.'
  return 'Nenhuma assinatura encontrada.'
})

function load() {
  return store.fetchSubscriptions({
    page: currentPage.value,
    size: pageSize.value,
    userId: userId.value,
    status: status.value,
    planCode: planCode.value,
    cycle: cycle.value,
  })
}

function loadWithReset() {
  if (currentPage.value !== 0) {
    currentPage.value = 0
  } else {
    load()
  }
}

let filterTimer
let filtersReady = false

watch([userId, status, planCode, cycle, pageSize], () => {
  if (!filtersReady) return
  clearTimeout(filterTimer)
  filterTimer = setTimeout(() => loadWithReset(), 250)
})

watch(currentPage, () => {
  if (filtersReady) load()
})

onMounted(() => {
  filtersReady = true
  load()
})

onUnmounted(() => clearTimeout(filterTimer))

function clearFilters() {
  userId.value = ''
  status.value = ''
  planCode.value = ''
  cycle.value = ''
}

function openSubscription(subscription) {
  selected.value = { ...subscription }
}

async function handleUpdated(updated) {
  if (!updated) return
  if (selected.value) selected.value = { ...updated }
  await load()

  if (!store.error && !store.subscriptions.length && currentPage.value > 0) {
    currentPage.value -= 1
  }
}
</script>

<template>
  <LayoutAuthenticated>
    <SectionMain>
      <SectionTitleLineWithButton
        :icon="mdiCreditCardOutline"
        title="Pagamentos e assinaturas"
        main
      >
        <BaseButton
          v-if="hasFilters"
          color="whiteDark"
          label="Limpar filtros"
          small
          :disabled="store.isLoading"
          @click="clearFilters"
        />
        <BaseButton
          :icon="mdiRefresh"
          color="whiteDark"
          small
          title="Atualizar lista"
          :disabled="store.isLoading"
          @click="load"
        />
      </SectionTitleLineWithButton>

      <NotificationBar v-if="store.error" color="danger" :icon="mdiAlertCircleOutline">
        {{ store.error }}
      </NotificationBar>

      <CardBox has-table>
        <div class="grid gap-3 border-b border-line bg-paper/40 p-4 md:grid-cols-2 xl:grid-cols-5">
          <FormControl
            v-model="userId"
            placeholder="ID do usuário (UUID)"
            aria-label="Filtrar por ID do usuário"
          />
          <select v-model="status" class="control px-3" aria-label="Filtrar por status">
            <option value="">Todos os status</option>
            <option v-for="item in STATUS_OPTIONS" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
          <select v-model="planCode" class="control px-3" aria-label="Filtrar por plano">
            <option value="">Todos os planos</option>
            <option v-for="item in PLAN_OPTIONS" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
          <select v-model="cycle" class="control px-3" aria-label="Filtrar por ciclo">
            <option value="">Todos os ciclos</option>
            <option v-for="item in CYCLE_OPTIONS" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
          <select v-model.number="pageSize" class="control px-3" aria-label="Itens por página">
            <option v-for="size in PAGE_SIZES" :key="size" :value="size">
              {{ size }} por página
            </option>
          </select>
        </div>

        <table>
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Plano</th>
              <th>Ciclo</th>
              <th>Status</th>
              <th>Período atual</th>
              <th>Carência / Trial</th>
              <th>Datas</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="subscription in store.subscriptions" :key="subscription.id">
              <td data-label="Usuário">
                <div class="min-w-0">
                  <NuxtLink
                    v-if="subscription.userId"
                    :to="`/clientes/usuarios/${subscription.userId}`"
                    class="font-medium break-words text-ink transition-colors hover:text-accent"
                  >
                    {{ userLabel(subscription) }}
                  </NuxtLink>
                  <span v-else class="font-medium break-words text-ink">
                    {{ userLabel(subscription) }}
                  </span>
                  <div
                    v-if="subscription.email && subscription.email !== userLabel(subscription)"
                    class="text-xs break-all text-ink-faint"
                  >
                    {{ subscription.email }}
                  </div>
                </div>
              </td>
              <td data-label="Plano">
                <div class="font-medium text-ink">{{ planLabel(subscription) }}</div>
                <div class="text-[11px] text-ink-faint">{{ subscription.planCode }}</div>
              </td>
              <td data-label="Ciclo">{{ cycleLabel(subscription.cycle) }}</td>
              <td data-label="Status">
                <div class="flex flex-col items-start gap-1">
                  <span class="tag" :class="statusTagClass(subscription.status)">
                    {{ statusLabel(subscription.status) }}
                  </span>
                  <span
                    v-if="
                      subscription.cancelAtPeriodEnd && subscription.status !== 'CANCELED'
                    "
                    class="tag border-warn/25 bg-warn-soft text-warn"
                  >
                    Cancelamento agendado
                  </span>
                </div>
              </td>
              <td data-label="Período atual">
                <div v-if="subscription.currentPeriodStart || subscription.currentPeriodEnd" class="text-xs">
                  <div class="text-ink">{{ formatDateTime(subscription.currentPeriodStart) }}</div>
                  <div class="text-ink-faint">
                    até {{ formatDateTime(subscription.currentPeriodEnd) }}
                  </div>
                </div>
                <span v-else>—</span>
              </td>
              <td data-label="Carência / Trial">
                <div class="text-xs">
                  <div :class="subscription.graceUntil ? 'font-medium text-warn' : 'text-ink-soft'">
                    Carência: {{ formatDateTime(subscription.graceUntil) }}
                  </div>
                  <div class="text-ink-faint">
                    Trial: {{ formatDateTime(subscription.trialEnd) }}
                  </div>
                </div>
              </td>
              <td data-label="Datas">
                <div class="text-xs">
                  <div class="text-ink-soft">
                    Criado: {{ formatDateTime(subscription.createdAt) }}
                  </div>
                  <div class="text-ink-faint">
                    Atualizado: {{ formatDateTime(subscription.updatedAt) }}
                  </div>
                </div>
              </td>
              <td data-label="Ações" class="whitespace-nowrap before:hidden lg:w-1">
                <BaseButton
                  color="info"
                  :icon="mdiCreditCardOutline"
                  label="Gerenciar"
                  small
                  @click="openSubscription(subscription)"
                />
              </td>
            </tr>
            <tr v-if="!store.subscriptions.length">
              <td colspan="8" class="py-8 text-center text-ink-soft">{{ emptyMessage }}</td>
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
              Página {{ currentPage + 1 }} de {{ numPages }} · {{ store.meta.total }} registro(s)
            </small>
          </div>
        </div>
      </CardBox>

      <SubscriptionModal
        v-model="isModalOpen"
        :subscription="selected"
        @updated="handleUpdated"
      />
    </SectionMain>
  </LayoutAuthenticated>
</template>
