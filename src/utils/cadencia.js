function addDias(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

// Sugestão de próxima ação por tipo + resultado
const SUGESTOES = {
  ligacao: {
    nao_atendeu:            { acao: 'Ligar de novo',            dias: 1 },
    callback:               { acao: 'Ligar (pediu callback)',   dias: 1 },
    atendeu_interessado:    { acao: 'Follow-up',                dias: 2 },
    atendeu_pediu_proposta: { acao: 'Enviar proposta',          dias: 2 },
    atendeu_sem_interesse:  { acao: 'Reativar contato',         dias: 30 },
  },
  whatsapp: {
    nao_respondeu:            { acao: 'Tentar novo contato',      dias: 2 },
    respondeu_interessado:    { acao: 'Follow-up',                dias: 2 },
    respondeu_pediu_proposta: { acao: 'Enviar proposta',          dias: 2 },
    respondeu_sem_interesse:  { acao: 'Reativar contato',         dias: 30 },
    callback:                 { acao: 'Ligar conforme pedido',    dias: 1 },
  },
  email: {
    respondeu:      { acao: 'Follow-up e-mail',  dias: 2 },
    nao_respondeu:  { acao: 'Reenviar e-mail',   dias: 3 },
    pediu_proposta: { acao: 'Enviar proposta',   dias: 2 },
  },
  visita: {
    realizada_interessado: { acao: 'Enviar proposta',    dias: 2 },
    realizada_proposta:    { acao: 'Follow-up proposta', dias: 3 },
    cancelada:             { acao: 'Reagendar visita',   dias: 2 },
    reagendada:            { acao: 'Confirmar visita',   dias: 2 },
  },
  reuniao: {
    realizada_fechamento: { acao: 'Fechar contrato',    dias: 2 },
    realizada_proposta:   { acao: 'Follow-up proposta', dias: 3 },
    cancelada:            { acao: 'Reagendar reunião',  dias: 2 },
    reagendada:           { acao: 'Confirmar reunião',  dias: 2 },
  },
  proposta: {
    enviada:    { acao: 'Follow-up proposta',  dias: 3 },
    em_analise: { acao: 'Follow-up proposta',  dias: 3 },
    aceita:     { acao: 'Formalizar contrato', dias: 2 },
    recusada:   { acao: 'Entender objeção',    dias: 1 },
  },
  follow_up: {
    avancou: { acao: 'Próximo follow-up',    dias: 3 },
    manteve:  { acao: 'Follow-up',            dias: 3 },
    perdeu:   { acao: 'Tentar reativar',      dias: 15 },
  },
  outro: {
    positivo: { acao: 'Follow-up', dias: 2 },
    neutro:   { acao: 'Follow-up', dias: 3 },
    negativo: { acao: 'Reativar contato', dias: 7 },
  },
}

/**
 * Retorna { acao: string, data: "YYYY-MM-DD" } sugerida após uma ação.
 */
export function sugerirProximaAcao(tipo, resultado) {
  const s = SUGESTOES[tipo]?.[resultado]
  if (!s) return { acao: 'Follow-up', data: addDias(3) }
  return { acao: s.acao, data: addDias(s.dias) }
}
