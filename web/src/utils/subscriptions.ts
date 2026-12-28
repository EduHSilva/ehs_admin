type SubscriptionLike = {
  planCode?: string | null
  planName?: string | null
  username?: string | null
  email?: string | null
  userId?: string | null
}

export const PLAN_LABELS: Record<string, string> = {
  FINANCES: 'Finanças',
  BUDGETS: 'Orçamentos',
  FITNESS: 'Fitness',
  ALL: 'Tudo',
}

export const PLAN_OPTIONS = [
  { value: 'FINANCES', label: 'Finanças' },
  { value: 'BUDGETS', label: 'Orçamentos' },
  { value: 'FITNESS', label: 'Fitness' },
  { value: 'ALL', label: 'Tudo' },
]

export const CYCLE_LABELS: Record<string, string> = {
  MONTHLY: 'Mensal',
  QUARTERLY: 'Trimestral',
  YEARLY: 'Anual',
}

export const CYCLE_OPTIONS = [
  { value: 'MONTHLY', label: 'Mensal' },
  { value: 'QUARTERLY', label: 'Trimestral' },
  { value: 'YEARLY', label: 'Anual' },
]

export const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  TRIALING: 'Em teste',
  ACTIVE: 'Ativa',
  GRACE: 'Em carência',
  CANCELED: 'Cancelada',
}

export const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pendente' },
  { value: 'TRIALING', label: 'Em teste' },
  { value: 'ACTIVE', label: 'Ativa' },
  { value: 'GRACE', label: 'Em carência' },
  { value: 'CANCELED', label: 'Cancelada' },
]

export function planLabel(subscription?: SubscriptionLike | null): string {
  if (!subscription) return '—'
  return (
    (subscription.planCode ? PLAN_LABELS[subscription.planCode] : '') ||
    subscription.planName ||
    subscription.planCode ||
    '—'
  )
}

export function cycleLabel(cycle?: string | null): string {
  if (!cycle) return '—'
  return CYCLE_LABELS[cycle] || cycle
}

export function statusLabel(status?: string | null): string {
  if (!status) return '—'
  return STATUS_LABELS[status] || status
}

export function statusTagClass(status?: string | null): string {
  if (status === 'ACTIVE') return 'border-ok/30 bg-ok-soft text-ok'
  if (status === 'TRIALING') return 'border-accent-border bg-accent-soft text-accent'
  if (status === 'GRACE') return 'border-warn/25 bg-warn-soft text-warn'
  if (status === 'CANCELED') return 'border-bad/25 bg-bad-soft text-bad'
  return 'border-line bg-paper-2 text-ink-soft'
}

export function userLabel(subscription?: SubscriptionLike | null): string {
  if (!subscription) return 'Usuário desconhecido'
  return (
    subscription.username ||
    subscription.email ||
    subscription.userId ||
    'Usuário desconhecido'
  )
}

export function formatDateTime(value?: string | number | Date | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatCurrencyCents(
  amountCents?: number | string | null,
  currency?: string | null,
): string {
  if (amountCents === null || amountCents === undefined) return '—'
  const amount = Number(amountCents)
  if (Number.isNaN(amount)) return '—'
  const code = (currency || 'BRL').toUpperCase()
  try {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: code }).format(
      amount / 100,
    )
  } catch {
    return `${(amount / 100).toFixed(2)} ${code}`
  }
}
