<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  mdiAlertCircleOutline,
  mdiCancel,
  mdiCashRefund,
  mdiCheckCircleOutline,
  mdiSync,
} from '@mdi/js'
import OverlayLayer from './OverlayLayer.vue'
import CardBox from './CardBox.vue'
import CardBoxModalHeader from './CardBoxModalHeader.vue'
import CardBoxModalBody from './CardBoxModalBody.vue'
import CardBoxComponentFooter from './CardBoxComponentFooter.vue'
import NotificationBar from './NotificationBar.vue'
import BaseButton from './BaseButton.vue'
import BaseButtons from './BaseButtons.vue'
import FormCheckRadio from './FormCheckRadio.vue'
import { subscriptionsStore } from '../stores/subscriptionsStore'
import {
  cycleLabel,
  formatCurrencyCents,
  formatDateTime,
  planLabel,
  statusLabel,
  statusTagClass,
  userLabel,
} from '../utils/subscriptions'

const props = defineProps({
  modelValue: Boolean,
  subscription: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['update:modelValue', 'updated'])

const store = subscriptionsStore()
const current = ref(null)
const stage = ref('details')
const processing = ref(false)
const error = ref('')
const success = ref('')
const cancelMode = ref('true')
const refundResult = ref(null)

let wasOpen = false
let openedId = null

watch(
  () => [props.modelValue, props.subscription?.id],
  ([isOpen, id]) => {
    if (!isOpen) {
      wasOpen = false
      openedId = null
      return
    }

    // Só reinicia o estado ao abrir o modal ou trocar de assinatura. Atualizações
    // da mesma assinatura (ex.: após uma ação) não devem apagar o feedback.
    if (wasOpen && id === openedId) return

    wasOpen = true
    openedId = id ?? null
    current.value = props.subscription ? { ...props.subscription } : null
    stage.value = 'details'
    processing.value = false
    error.value = ''
    success.value = ''
    cancelMode.value = 'true'
    refundResult.value = null
  },
  { immediate: true },
)

const title = computed(() => {
  if (stage.value === 'cancel') return 'Cancelar assinatura'
  if (stage.value === 'refund') return 'Reembolsar última cobrança'
  if (stage.value === 'resync') return 'Ressincronizar com Stripe'
  if (stage.value === 'refundResult') return 'Reembolso solicitado'
  return current.value ? `Assinatura de ${userLabel(current.value)}` : 'Assinatura'
})

// Cancelar continua permitido em PENDING sem vínculo (o backend cancela o
// checkout localmente); nos demais casos sem vínculo o backend responde 409
// "Assinatura sem vínculo com o Stripe" e a ação fica desabilitada com aviso.
const cancelDisabledReason = computed(() => {
  if (!current.value) return ''
  if (current.value.status === 'CANCELED') return 'Assinatura já está cancelada'
  if (!current.value.stripeSubscriptionId && current.value.status !== 'PENDING') {
    return 'Assinatura sem vínculo com o Stripe'
  }
  return ''
})

const stripeDisabledReason = computed(() => {
  if (!current.value) return ''
  if (!current.value.stripeSubscriptionId) return 'Assinatura sem vínculo com o Stripe'
  return ''
})

const isCanceled = computed(() => current.value?.status === 'CANCELED')

function close() {
  if (processing.value) return
  emit('update:modelValue', false)
}

function backToDetails() {
  error.value = ''
  stage.value = 'details'
}

function startCancel() {
  if (cancelDisabledReason.value) return
  error.value = ''
  success.value = ''
  cancelMode.value = 'true'
  stage.value = 'cancel'
}

function startRefund() {
  if (stripeDisabledReason.value) return
  error.value = ''
  success.value = ''
  stage.value = 'refund'
}

function startResync() {
  if (stripeDisabledReason.value) return
  error.value = ''
  success.value = ''
  stage.value = 'resync'
}

function applyUpdated(updated) {
  if (!updated) return
  current.value = { ...current.value, ...updated }
  emit('updated', current.value)
}

async function submitCancel() {
  if (!current.value || processing.value) return
  processing.value = true
  error.value = ''
  const previousStatus = current.value.status
  const atPeriodEnd = cancelMode.value === 'true'
  const result = await store.cancelSubscription(current.value.id, atPeriodEnd)
  processing.value = false

  if (!result.ok) {
    error.value = result.error
    return
  }

  applyUpdated(result.data)
  if (previousStatus === 'PENDING' && current.value.status === 'CANCELED') {
    success.value = 'Assinatura pendente cancelada com sucesso.'
  } else if (atPeriodEnd && current.value.status !== 'CANCELED') {
    success.value = `Cancelamento agendado para o fim do período (${formatDateTime(current.value.currentPeriodEnd)}).`
  } else if (atPeriodEnd) {
    success.value = 'Cancelamento ao fim do período registrado com sucesso.'
  } else {
    success.value = 'Assinatura cancelada imediatamente com sucesso.'
  }
  stage.value = 'details'
}

async function submitRefund() {
  if (!current.value || processing.value) return
  processing.value = true
  error.value = ''
  const result = await store.refundSubscription(current.value.id)
  processing.value = false

  if (!result.ok) {
    error.value = result.error
    return
  }

  refundResult.value = result.data
  success.value = ''
  stage.value = 'refundResult'
}

async function submitResync(fromResult = false) {
  if (!current.value || processing.value) return
  processing.value = true
  error.value = ''
  const result = await store.resyncSubscription(current.value.id)
  processing.value = false

  if (!result.ok) {
    error.value = result.error
    return
  }

  applyUpdated(result.data)
  success.value = 'Assinatura ressincronizada com o Stripe.'
  stage.value = fromResult ? 'refundResult' : 'details'
}

function onKeydown(event) {
  if (event.key === 'Escape' && props.modelValue) {
    close()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <OverlayLayer v-if="modelValue && current" @overlay-click="close">
    <CardBox
      class="z-50 max-h-[calc(100dvh-(--spacing(40)))] w-11/12 max-w-2xl animate-fade-in shadow-(--shadow-pop)"
      is-modal
      has-component-layout
    >
      <CardBoxModalHeader :title="title" has-cancel @cancel="close" />

      <CardBoxModalBody>
        <NotificationBar v-if="error" color="danger" :icon="mdiAlertCircleOutline">
          {{ error }}
        </NotificationBar>
        <NotificationBar v-if="success" color="success" :icon="mdiCheckCircleOutline">
          {{ success }}
        </NotificationBar>

        <div v-if="stage === 'details'" class="space-y-4">
          <dl class="grid gap-4 text-sm sm:grid-cols-2">
            <div class="min-w-0">
              <dt class="text-ink-faint">Usuário</dt>
              <dd class="font-medium break-words">
                <NuxtLink
                  v-if="current.userId"
                  :to="`/clientes/usuarios/${current.userId}`"
                  class="text-ink transition-colors hover:text-accent"
                >
                  {{ userLabel(current) }}
                </NuxtLink>
                <span v-else>{{ userLabel(current) }}</span>
              </dd>
              <dd v-if="current.email && current.username" class="text-xs break-words text-ink-faint">
                {{ current.email }}
              </dd>
              <dd v-if="current.userId" class="font-mono text-[11px] break-all text-ink-faint">
                {{ current.userId }}
              </dd>
            </div>
            <div>
              <dt class="text-ink-faint">Plano</dt>
              <dd class="font-medium">
                {{ planLabel(current) }}
                <span class="text-xs font-normal text-ink-faint">({{ current.planCode }})</span>
              </dd>
              <dd v-if="current.planName && current.planName !== planLabel(current)" class="text-xs text-ink-faint">
                {{ current.planName }}
              </dd>
            </div>
            <div>
              <dt class="text-ink-faint">Ciclo</dt>
              <dd class="font-medium">
                {{ cycleLabel(current.cycle) }}
                <span class="text-xs font-normal text-ink-faint">({{ current.cycle }})</span>
              </dd>
            </div>
            <div>
              <dt class="text-ink-faint">Status</dt>
              <dd class="flex flex-wrap items-center gap-2">
                <span class="tag" :class="statusTagClass(current.status)">
                  {{ statusLabel(current.status) }}
                </span>
                <span
                  v-if="current.cancelAtPeriodEnd && current.status !== 'CANCELED'"
                  class="tag border-warn/25 bg-warn-soft text-warn"
                >
                  Cancelamento agendado
                </span>
              </dd>
              <dd v-if="current.stripeStatus" class="mt-1 text-xs text-ink-faint">
                Stripe: {{ current.stripeStatus }}
              </dd>
            </div>
            <div>
              <dt class="text-ink-faint">Período atual</dt>
              <dd class="text-ink">
                {{ formatDateTime(current.currentPeriodStart) }} até
                {{ formatDateTime(current.currentPeriodEnd) }}
              </dd>
            </div>
            <div>
              <dt class="text-ink-faint">Carência</dt>
              <dd :class="current.graceUntil ? 'font-medium text-warn' : ''">
                {{ formatDateTime(current.graceUntil) }}
              </dd>
            </div>
            <div>
              <dt class="text-ink-faint">Trial</dt>
              <dd>{{ formatDateTime(current.trialEnd) }}</dd>
            </div>
            <div>
              <dt class="text-ink-faint">Cancelamento ao fim do período</dt>
              <dd>{{ current.cancelAtPeriodEnd ? 'Sim' : 'Não' }}</dd>
            </div>
            <div>
              <dt class="text-ink-faint">Criado em</dt>
              <dd>{{ formatDateTime(current.createdAt) }}</dd>
            </div>
            <div>
              <dt class="text-ink-faint">Atualizado em</dt>
              <dd>{{ formatDateTime(current.updatedAt) }}</dd>
            </div>
            <div class="min-w-0">
              <dt class="text-ink-faint">ID da assinatura</dt>
              <dd class="font-mono text-xs break-all">{{ current.id }}</dd>
            </div>
            <div class="min-w-0">
              <dt class="text-ink-faint">Stripe</dt>
              <dd class="font-mono text-xs break-all text-ink-soft">
                <div>Assinatura: {{ current.stripeSubscriptionId || '—' }}</div>
                <div>Cliente: {{ current.stripeCustomerId || '—' }}</div>
              </dd>
            </div>
          </dl>

          <div class="rounded-md border border-line bg-paper-2/40 p-4">
            <h3 class="mb-3 font-display text-base font-semibold tracking-[-0.02em]">
              Ações de suporte
            </h3>
            <div class="flex flex-wrap gap-2">
              <BaseButton
                color="danger"
                outline
                :icon="mdiCancel"
                label="Cancelar assinatura"
                small
                :disabled="Boolean(cancelDisabledReason) || processing"
                :title="cancelDisabledReason || 'Cancelar assinatura'"
                @click="startCancel"
              />
              <BaseButton
                color="danger"
                outline
                :icon="mdiCashRefund"
                label="Reembolsar última cobrança"
                small
                :disabled="Boolean(stripeDisabledReason) || processing"
                :title="stripeDisabledReason || 'Reembolsar última cobrança'"
                @click="startRefund"
              />
              <BaseButton
                color="info"
                :icon="mdiSync"
                label="Ressincronizar com Stripe"
                small
                :disabled="Boolean(stripeDisabledReason) || processing"
                :title="stripeDisabledReason || 'Ressincronizar com Stripe'"
                @click="startResync"
              />
            </div>
            <p v-if="isCanceled" class="mt-3 text-xs text-ink-soft">
              A assinatura já está cancelada; o cancelamento não pode ser aplicado novamente.
            </p>
            <p
              v-else-if="stripeDisabledReason && current.status === 'PENDING'"
              class="mt-3 text-xs text-ink-soft"
            >
              Assinatura pendente sem vínculo com o Stripe: apenas o cancelamento local está
              disponível.
            </p>
            <p v-else-if="stripeDisabledReason" class="mt-3 text-xs text-ink-soft">
              Ações no Stripe indisponíveis: assinatura sem vínculo com o Stripe.
            </p>
            <p class="mt-3 text-xs text-ink-soft">
              Cancelamento e reembolso são executados no Stripe e não podem ser desfeitos.
              Erros e mensagens do backend são exibidos aqui.
            </p>
          </div>
        </div>

        <div v-else-if="stage === 'cancel'" class="space-y-4">
          <p class="text-sm text-ink-soft">
            Escolha como o cancelamento deve ser aplicado. A ação é executada no Stripe quando
            houver vínculo e não pode ser desfeita.
          </p>
          <div class="space-y-3">
            <div
              class="rounded-md border p-3"
              :class="
                cancelMode === 'true'
                  ? 'border-accent-border bg-accent-soft/40'
                  : 'border-line bg-paper-2/30'
              "
            >
              <FormCheckRadio
                v-model="cancelMode"
                type="radio"
                name="cancel-at-period-end"
                input-value="true"
                label="Ao fim do período (recomendado)"
              />
              <p class="mt-1 pl-7 text-xs text-ink-soft">
                Agenda o cancelamento para o término do período já pago
                ({{ formatDateTime(current.currentPeriodEnd) }}): o acesso continua até lá e não
                há renovação. Em assinaturas pendentes, o checkout é cancelado localmente.
              </p>
            </div>
            <div
              class="rounded-md border p-3"
              :class="
                cancelMode === 'false'
                  ? 'border-accent-border bg-accent-soft/40'
                  : 'border-line bg-paper-2/30'
              "
            >
              <FormCheckRadio
                v-model="cancelMode"
                type="radio"
                name="cancel-at-period-end"
                input-value="false"
                label="Imediatamente"
              />
              <p class="mt-1 pl-7 text-xs text-ink-soft">
                Cancela agora no Stripe e localmente: o status vira Cancelada e o acesso pago é
                encerrado na hora. Não há reembolso automático; se precisar devolver a última
                cobrança, use a ação de reembolso.
              </p>
            </div>
          </div>
        </div>

        <div v-else-if="stage === 'refund'" class="space-y-3 text-sm text-ink-soft">
          <p>
            Reembolsar a última cobrança paga desta assinatura no Stripe? O valor e a moeda são
            definidos pela fatura paga mais recente e a operação não pode ser desfeita.
          </p>
          <ul class="list-disc space-y-1 pl-5">
            <li>O status local não é alterado automaticamente pelo reembolso.</li>
            <li>
              Após concluir, o resumo do reembolso será exibido e você poderá usar
              <b>Ressincronizar com Stripe</b> para trazer o estado atualizado.
            </li>
          </ul>
        </div>

        <div v-else-if="stage === 'resync'" class="space-y-3 text-sm text-ink-soft">
          <p>
            Ressincronizar com o Stripe? O estado canônico da assinatura será re-buscado no
            Stripe e aplicado localmente (status, datas, carência e cancelamento ao fim do
            período).
          </p>
          <p>
            A ação apenas lê o estado no Stripe; não cria vínculo nem altera a assinatura no
            provedor.
          </p>
        </div>

        <div v-else-if="stage === 'refundResult' && refundResult" class="space-y-4">
          <p class="text-sm text-ink-soft">
            Reembolso solicitado ao Stripe. Confira o resumo retornado:
          </p>
          <dl class="grid gap-3 rounded-md border border-line bg-paper-2/40 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-ink-faint">Valor</dt>
              <dd class="font-semibold text-ink">
                {{ formatCurrencyCents(refundResult.amountCents, refundResult.currency) }}
              </dd>
            </div>
            <div>
              <dt class="text-ink-faint">Moeda</dt>
              <dd>{{ refundResult.currency || '—' }}</dd>
            </div>
            <div>
              <dt class="text-ink-faint">Status</dt>
              <dd>
                <span class="tag">{{ refundResult.status || '—' }}</span>
              </dd>
            </div>
            <div class="min-w-0">
              <dt class="text-ink-faint">ID do reembolso</dt>
              <dd class="font-mono text-xs break-all">{{ refundResult.refundId || '—' }}</dd>
            </div>
            <div v-if="refundResult.chargeId" class="min-w-0">
              <dt class="text-ink-faint">ID da cobrança</dt>
              <dd class="font-mono text-xs break-all">{{ refundResult.chargeId }}</dd>
            </div>
            <div v-if="refundResult.paymentIntentId" class="min-w-0">
              <dt class="text-ink-faint">Payment Intent</dt>
              <dd class="font-mono text-xs break-all">{{ refundResult.paymentIntentId }}</dd>
            </div>
          </dl>
          <p class="text-sm text-ink-soft">
            O status local não foi alterado por esta ação. Use
            <b>Ressincronizar com Stripe</b> para atualizar a assinatura com o estado atual do
            Stripe.
          </p>
          <p class="text-xs text-ink-soft">
            Status atual da assinatura: <b>{{ statusLabel(current.status) }}</b>
          </p>
        </div>
      </CardBoxModalBody>

      <CardBoxComponentFooter>
        <BaseButtons v-if="stage === 'details'">
          <BaseButton color="whiteDark" label="Fechar" :disabled="processing" @click="close" />
        </BaseButtons>

        <BaseButtons v-else-if="stage === 'cancel'">
          <BaseButton
            color="whiteDark"
            label="Voltar"
            :disabled="processing"
            @click="backToDetails"
          />
          <BaseButton
            color="danger"
            :label="
              processing
                ? 'Cancelando...'
                : cancelMode === 'true'
                  ? 'Cancelar ao fim do período'
                  : 'Cancelar imediatamente'
            "
            :disabled="processing"
            @click="submitCancel"
          />
        </BaseButtons>

        <BaseButtons v-else-if="stage === 'refund'">
          <BaseButton
            color="whiteDark"
            label="Voltar"
            :disabled="processing"
            @click="backToDetails"
          />
          <BaseButton
            color="danger"
            :label="processing ? 'Reembolsando...' : 'Reembolsar cobrança'"
            :disabled="processing"
            @click="submitRefund"
          />
        </BaseButtons>

        <BaseButtons v-else-if="stage === 'resync'">
          <BaseButton
            color="whiteDark"
            label="Voltar"
            :disabled="processing"
            @click="backToDetails"
          />
          <BaseButton
            color="info"
            :icon="mdiSync"
            :label="processing ? 'Ressincronizando...' : 'Ressincronizar com Stripe'"
            :disabled="processing"
            @click="submitResync(false)"
          />
        </BaseButtons>

        <BaseButtons v-else-if="stage === 'refundResult'">
          <BaseButton
            color="info"
            :icon="mdiSync"
            :label="processing ? 'Ressincronizando...' : 'Ressincronizar com Stripe'"
            :disabled="processing"
            @click="submitResync(true)"
          />
          <BaseButton color="whiteDark" label="Fechar" :disabled="processing" @click="close" />
        </BaseButtons>
      </CardBoxComponentFooter>
    </CardBox>
  </OverlayLayer>
</template>
