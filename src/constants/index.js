// ─── Etapas do funil ────────────────────────────────────────────────────────
export const ETAPAS = {
  LEAD: 'lead',
  QUALIFICACAO: 'qualificacao',
  NEGOCIACAO: 'negociacao',
}

export const ETAPAS_LABELS = {
  lead: 'Lead',
  qualificacao: 'Qualificação',
  negociacao: 'Negociação',
}

// ─── Classificação de temperatura ───────────────────────────────────────────
export const CLASSIFICACOES = {
  FRIO: 'frio',
  MORNO: 'morno',
  QUENTE: 'quente',
}

export const CLASSIFICACOES_LABELS = {
  frio: 'Frio',
  morno: 'Morno',
  quente: 'Quente',
}

// ─── Origem do lead ─────────────────────────────────────────────────────────
export const ORIGENS = {
  INDICACAO: 'indicacao',
  SITE: 'site',
  INSTAGRAM: 'instagram',
  FACEBOOK: 'facebook',
  GOOGLE_ADS: 'google_ads',
  WHATSAPP: 'whatsapp',
  LIGACAO: 'ligacao',
  FEIRÃO: 'feirao',
  OUTRO: 'outro',
}

export const ORIGENS_LABELS = {
  indicacao: 'Indicação',
  site: 'Site',
  instagram: 'Instagram',
  facebook: 'Facebook',
  google_ads: 'Google Ads',
  whatsapp: 'WhatsApp',
  ligacao: 'Ligação',
  feirao: 'Feirão',
  outro: 'Outro',
}

// ─── Motivo de perda ────────────────────────────────────────────────────────
export const MOTIVOS_PERDA = {
  PRECO: 'preco',
  CONCORRENTE: 'concorrente',
  SEM_INTERESSE: 'sem_interesse',
  SEM_CREDITO: 'sem_credito',
  IMOVEL_PROPRIO: 'imovel_proprio',
  NAO_RETORNOU: 'nao_retornou',
  OUTRO: 'outro',
}

export const MOTIVOS_PERDA_LABELS = {
  preco: 'Preço',
  concorrente: 'Concorrente',
  sem_interesse: 'Sem interesse',
  sem_credito: 'Sem crédito',
  imovel_proprio: 'Imóvel não próprio',
  nao_retornou: 'Não retornou',
  outro: 'Outro',
}

// ─── Tipo de ação ────────────────────────────────────────────────────────────
export const TIPOS_ACAO = {
  LIGACAO: 'ligacao',
  WHATSAPP: 'whatsapp',
  EMAIL: 'email',
  VISITA: 'visita',
  REUNIAO: 'reuniao',
  PROPOSTA: 'proposta',
  FOLLOW_UP: 'follow_up',
  OUTRO: 'outro',
}

export const TIPOS_ACAO_LABELS = {
  ligacao: 'Ligação',
  whatsapp: 'WhatsApp',
  email: 'E-mail',
  visita: 'Visita',
  reuniao: 'Reunião',
  proposta: 'Proposta',
  follow_up: 'Follow-up',
  outro: 'Outro',
}

// ─── Resultados por tipo de ação ─────────────────────────────────────────────
export const RESULTADOS_POR_TIPO = {
  ligacao: {
    nao_atendeu:            'Não atendeu',
    callback:               'Pediu para ligar de volta',
    atendeu_interessado:    'Atendeu — interessado',
    atendeu_pediu_proposta: 'Atendeu — pediu proposta',
    atendeu_sem_interesse:  'Atendeu — sem interesse agora',
  },
  whatsapp: {
    nao_respondeu:            'Não respondeu',
    callback:                 'Pediu para ligar de volta',
    respondeu_interessado:    'Respondeu — interessado',
    respondeu_pediu_proposta: 'Respondeu — pediu proposta',
    respondeu_sem_interesse:  'Respondeu — sem interesse agora',
  },
  email: {
    nao_respondeu:  'Não respondeu',
    respondeu:      'Respondeu',
    pediu_proposta: 'Pediu proposta',
  },
  visita: {
    cancelada:             'Cancelada',
    reagendada:            'Reagendada',
    realizada_interessado: 'Realizada — interessado',
    realizada_proposta:    'Realizada — proposta enviada',
  },
  reuniao: {
    cancelada:            'Cancelada',
    reagendada:           'Reagendada',
    realizada_proposta:   'Realizada — proposta enviada',
    realizada_fechamento: 'Realizada — fechamento próximo',
  },
  proposta: {
    enviada:    'Enviada',
    em_analise: 'Em análise',
    aceita:     'Aceita',
    recusada:   'Recusada',
  },
  follow_up: {
    avancou: 'Avançou',
    manteve:  'Manteve interesse',
    perdeu:   'Perdeu interesse',
  },
  outro: {
    positivo: 'Positivo',
    neutro:   'Neutro',
    negativo: 'Negativo',
  },
}

// ─── Tipos de anexo obrigatórios para fechamento (Ganho) ─────────────────────
export const TIPOS_ANEXO = {
  CONTA_LUZ:        'conta_luz',
  DOCUMENTO_PESSOAL:'documento_pessoal',
  TERMO_ADESAO:     'termo_adesao',
}

export const TIPOS_ANEXO_LABELS = {
  conta_luz:         'Conta de Luz',
  documento_pessoal: 'Documento Pessoal',
  termo_adesao:      'Termo de Adesão Assinado',
}

// Probabilidade ponderada por etapa para forecast de pipeline
export const PROBABILIDADES_ETAPA = {
  lead:         0.10,
  qualificacao: 0.30,
  negociacao:   0.60,
  ganho:        1.00,
}

// ─── Papéis de usuário ───────────────────────────────────────────────────────
export const ROLES = {
  ADMIN: 'admin',
  VENDEDOR: 'vendedor',
}

// ─── Status do lead ──────────────────────────────────────────────────────────
export const STATUS_LEAD = {
  ABERTO: 'aberto',
  GANHO: 'ganho',
  PERDIDO: 'perdido',
}
