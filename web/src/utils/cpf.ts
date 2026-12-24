export function formatCpf(value?: string | null) {
  if (!value) return ''

  const digits = String(value).replace(/\D/g, '')

  if (digits.length !== 11) {
    return String(value)
  }

  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
}
