import { defineStore } from 'pinia'
import { ref } from 'vue'
import { createApi } from '../services/http'
import { getToken } from '../services/auth'

export type SubscriptionStatus = 'PENDING' | 'TRIALING' | 'ACTIVE' | 'GRACE' | 'CANCELED'

export type Subscription = {
  id: string
  userId: string
  username: string | null
  email: string | null
  planCode: string
  planName: string | null
  cycle: string
  status: SubscriptionStatus | string
  stripeStatus: string | null
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  graceUntil: string | null
  cancelAtPeriodEnd: boolean
  trialEnd: string | null
  createdAt: string | null
  updatedAt: string | null
}

export type SubscriptionRefund = {
  refundId: string | null
  chargeId: string | null
  paymentIntentId: string | null
  amountCents: number | null
  currency: string | null
  status: string | null
}

export type SubscriptionQuery = {
  page?: number
  size?: number
  status?: string
  planCode?: string
  cycle?: string
  userId?: string
}

export type PageMeta = {
  total: number
  page: number
  size: number
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string }

export function apiErrorMessage(error: any) {
  const backendMessage = error?.response?.data?.message

  if (typeof backendMessage === 'string' && backendMessage.trim()) {
    return backendMessage.trim()
  }

  const status = error?.response?.status

  if (status === 400) return 'Requisição inválida.'
  if (status === 403) return 'Acesso restrito a administradores.'
  if (status === 404) return 'Assinatura não encontrada.'
  if (status === 409) return 'Operação não permitida para o estado atual da assinatura.'
  if (status === 502 || status === 503) {
    return 'Serviço de pagamentos indisponível no momento. Tente novamente em instantes.'
  }
  if (!error?.response) {
    return 'Não foi possível comunicar com o serviço de pagamentos.'
  }

  return 'Não foi possível concluir a operação. Tente novamente.'
}

function buildParams(query: SubscriptionQuery) {
  const params: Record<string, string | number> = {
    page: query.page ?? 0,
    size: query.size ?? 20,
  }

  if (query.status) params.status = query.status
  if (query.planCode) params.planCode = query.planCode
  if (query.cycle) params.cycle = query.cycle

  const userId = query.userId?.trim()
  if (userId) params.userId = userId

  return params
}

export const subscriptionsStore = defineStore('subscriptionsStore', () => {
  const subscriptions = ref<Subscription[]>([])
  const meta = ref<PageMeta>({ total: 0, page: 0, size: 20 })
  const error = ref('')
  const isLoading = ref(false)
  let fetchSequence = 0

  const paymentsApi = () => {
    const api = createApi(useRuntimeConfig().public.paymentsApiUrl)
    api.defaults.headers.common.Authorization = `Bearer ${getToken()}`
    return api
  }

  function replaceSubscription(updated: Subscription | undefined | null) {
    if (!updated?.id) return

    const index = subscriptions.value.findIndex((item) => String(item.id) === String(updated.id))

    if (index >= 0) {
      subscriptions.value[index] = { ...subscriptions.value[index], ...updated }
    }
  }

  async function fetchSubscriptions(query: SubscriptionQuery = {}) {
    const sequence = ++fetchSequence
    error.value = ''
    isLoading.value = true

    try {
      const response = await paymentsApi().get('/admin/subscriptions', {
        params: buildParams(query),
      })
      if (sequence !== fetchSequence) return false

      const data = response?.data ?? {}
      subscriptions.value = Array.isArray(data.items) ? (data.items as Subscription[]) : []
      meta.value = {
        total: Number(data.total ?? 0),
        page: Number(data.page ?? query.page ?? 0),
        size: Number(data.size ?? query.size ?? 20),
      }
      return true
    } catch (requestError) {
      if (sequence !== fetchSequence) return false
      error.value = apiErrorMessage(requestError)
      return false
    } finally {
      if (sequence === fetchSequence) isLoading.value = false
    }
  }

  async function cancelSubscription(
    id: string,
    atPeriodEnd: boolean,
  ): Promise<ActionResult<Subscription>> {
    try {
      const response = await paymentsApi().post(`/admin/subscriptions/${id}/cancel`, {
        atPeriodEnd,
      })
      const data = response?.data as Subscription
      replaceSubscription(data)
      return { ok: true, data }
    } catch (requestError) {
      return { ok: false, error: apiErrorMessage(requestError) }
    }
  }

  async function refundSubscription(id: string): Promise<ActionResult<SubscriptionRefund>> {
    try {
      const response = await paymentsApi().post(`/admin/subscriptions/${id}/refund`)
      return { ok: true, data: response?.data as SubscriptionRefund }
    } catch (requestError) {
      return { ok: false, error: apiErrorMessage(requestError) }
    }
  }

  async function resyncSubscription(id: string): Promise<ActionResult<Subscription>> {
    try {
      const response = await paymentsApi().post(`/admin/subscriptions/${id}/resync`)
      const data = response?.data as Subscription
      replaceSubscription(data)
      return { ok: true, data }
    } catch (requestError) {
      return { ok: false, error: apiErrorMessage(requestError) }
    }
  }

  return {
    subscriptions,
    meta,
    error,
    isLoading,
    fetchSubscriptions,
    replaceSubscription,
    cancelSubscription,
    refundSubscription,
    resyncSubscription,
  }
})
