/**
 * Remove toda formatação e garante prefixo 55 (Brasil).
 * "(42) 99988-7766" → "5542999887766"
 */
export function normalizarTelefone(raw) {
  if (!raw) return ''
  const digits = String(raw).replace(/\D/g, '')
  if (!digits) return ''
  // Já tem DDI 55
  if (digits.startsWith('55') && digits.length >= 12) return digits
  // Adiciona DDI
  return '55' + digits
}

/**
 * Valida se o telefone normalizado é um número brasileiro plausível.
 * Aceita 12 dígitos (fixo) ou 13 dígitos (celular com 9).
 */
export function telefoneValido(normalizado) {
  if (!normalizado) return false
  return /^55\d{10,11}$/.test(normalizado)
}

/**
 * Formata para exibição: "5542999887766" → "(42) 99988-7766"
 */
export function formatarTelefone(normalizado) {
  if (!normalizado) return ''
  const digits = normalizado.startsWith('55') ? normalizado.slice(2) : normalizado
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return normalizado
}
