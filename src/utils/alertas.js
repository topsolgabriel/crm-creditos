function hojeStr() {
  return new Date().toISOString().slice(0, 10)
}

function diasDesde(timestamp) {
  if (!timestamp) return null
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
  return Math.floor((Date.now() - d.getTime()) / 86400000)
}

export const ALERTAS = {
  SEM_PROXIMA_ACAO:     'sem_proxima_acao',
  VENCIDO:              'vencido',
  QUENTE_SEM_ACAO_HOJE: 'quente_sem_acao_hoje',
  PARADO_7DIAS:         'parado_7dias',
  SEM_CONTATO_3DIAS:    'sem_contato_3dias',
  QUENTE_SEM_PROPOSTA:  'quente_sem_proposta',
}

export const ALERTAS_CONFIG = {
  sem_proxima_acao:     { label: 'Sem próxima ação', cor: '#dc2626' },
  vencido:              { label: 'Vencido',           cor: '#dc2626' },
  quente_sem_acao_hoje: { label: '🔥 Ação hoje',     cor: '#ea580c' },
  parado_7dias:         { label: 'Parado +7d',        cor: '#9333ea' },
  sem_contato_3dias:    { label: 'Sem contato +3d',   cor: '#d97706' },
  quente_sem_proposta:  { label: '🔥 Sem proposta',   cor: '#ea580c' },
}

/**
 * Retorna array de chaves de alertas ativos para um lead.
 */
export function calcularAlertas(lead) {
  const hoje = hojeStr()
  const alertas = []
  const diasContato = diasDesde(lead.ultimoContato)

  if (!lead.proximaAcao || !lead.dataProximaAcao) {
    alertas.push(ALERTAS.SEM_PROXIMA_ACAO)
  }

  if (lead.dataProximaAcao && lead.dataProximaAcao < hoje) {
    alertas.push(ALERTAS.VENCIDO)
  }

  if (lead.classificacao === 'quente' && lead.dataProximaAcao !== hoje) {
    alertas.push(ALERTAS.QUENTE_SEM_ACAO_HOJE)
  }

  if (diasContato === null || diasContato > 3) {
    alertas.push(ALERTAS.SEM_CONTATO_3DIAS)
  }

  if (diasContato !== null && diasContato > 7) {
    alertas.push(ALERTAS.PARADO_7DIAS)
  }

  if (lead.classificacao === 'quente' && lead.etapa !== 'negociacao') {
    alertas.push(ALERTAS.QUENTE_SEM_PROPOSTA)
  }

  return alertas
}
