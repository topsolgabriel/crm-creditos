import { collection, getDocs, query, where, orderBy, Timestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { PROBABILIDADES_ETAPA, MOTIVOS_PERDA_LABELS } from '../constants'
import { calcularAlertas, ALERTAS } from '../utils/alertas'

// ─── Carregamento ──────────────────────────────────────────────────────────────

export async function carregarAcoesLog({ role, uid }, dias = 30) {
  const corte = new Date()
  corte.setDate(corte.getDate() - dias)
  const constraints = [
    where('criadoEm', '>=', Timestamp.fromDate(corte)),
    orderBy('criadoEm', 'desc'),
  ]
  if (role === 'vendedor') constraints.push(where('vendedorId', '==', uid))
  const snap = await getDocs(query(collection(db, 'acoes_log'), ...constraints))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function tsToDate(v) {
  if (!v) return null
  return v.toDate ? v.toDate() : new Date(v)
}

function mediaArray(arr) {
  if (!arr.length) return 0
  return arr.reduce((s, v) => s + v, 0) / arr.length
}

function agruparPor(arr, key) {
  const map = {}
  for (const item of arr) {
    const k = item[key] ?? 'desconhecido'
    map[k] = (map[k] ?? 0) + 1
  }
  return map
}

// ─── Leading ──────────────────────────────────────────────────────────────────

export function calcularLeading(leads, acoesLog) {
  const hoje = new Date().toISOString().slice(0, 10)
  const sete = new Date(); sete.setDate(sete.getDate() - 7)

  // Ações por vendedor nos últimos 7 dias
  const acoes7 = acoesLog.filter((a) => {
    const d = tsToDate(a.criadoEm)
    return d && d >= sete
  })
  const acoesPorVendedor = agruparPor(acoes7, 'vendedorId')

  // % quentes com proposta enviada
  const leadsComProposta = new Set(
    acoesLog.filter((a) => a.tipo === 'proposta' && a.resultado === 'enviada').map((a) => a.leadId)
  )
  const quentes = leads.filter((l) => l.classificacao === 'quente')
  const pctPropostaQuentes = quentes.length
    ? Math.round((quentes.filter((l) => leadsComProposta.has(l.id)).length / quentes.length) * 100)
    : 0

  // Tempo médio até 1º contato (dias)
  const tempos1oContato = leads
    .filter((l) => l.ultimoContato && l.dataCriacao)
    .map((l) => (tsToDate(l.ultimoContato) - tsToDate(l.dataCriacao)) / 86400000)
    .filter((v) => v >= 0)
  const mediaTemp1oContato = Math.round(mediaArray(tempos1oContato) * 10) / 10

  // Leads sem próxima ação
  const semProximaAcao = leads.filter((l) =>
    (l.status === 'aberto' || !l.status) && calcularAlertas(l).includes(ALERTAS.SEM_PROXIMA_ACAO)
  ).length

  return { acoesPorVendedor, pctPropostaQuentes, mediaTemp1oContato, semProximaAcao }
}

// ─── Lagging ──────────────────────────────────────────────────────────────────

export function calcularLagging(leads) {
  const abertos  = leads.filter((l) => l.status === 'aberto' || !l.status)
  const ganhos   = leads.filter((l) => l.status === 'ganho')
  const perdidos = leads.filter((l) => l.status === 'perdido')
  const fechados = ganhos.length + perdidos.length

  const conversaoGeral = fechados ? Math.round((ganhos.length / fechados) * 100) : 0

  // Conversão por vendedor
  const conversaoPorVendedor = {}
  for (const lead of leads) {
    const v = lead.vendedorId ?? 'desconhecido'
    if (!conversaoPorVendedor[v]) conversaoPorVendedor[v] = { ganhos: 0, perdidos: 0 }
    if (lead.status === 'ganho')   conversaoPorVendedor[v].ganhos++
    if (lead.status === 'perdido') conversaoPorVendedor[v].perdidos++
  }
  for (const v of Object.keys(conversaoPorVendedor)) {
    const { ganhos: g, perdidos: p } = conversaoPorVendedor[v]
    conversaoPorVendedor[v].pct = g + p > 0 ? Math.round((g / (g + p)) * 100) : 0
  }

  // Leads por etapa (abertos)
  const porEtapa = agruparPor(abertos, 'etapa')

  // Motivos de perda
  const motivosPerda = agruparPor(perdidos, 'motivoPerda')

  // Ganhos por vendedor
  const ganhosPorVendedor = agruparPor(ganhos, 'vendedorId')

  return {
    total: leads.length, ganhos: ganhos.length, perdidos: perdidos.length,
    abertos: abertos.length, fechados, conversaoGeral,
    conversaoPorVendedor, porEtapa, motivosPerda, ganhosPorVendedor,
  }
}

// ─── Forecast ─────────────────────────────────────────────────────────────────

export function calcularForecast(leads) {
  const pipeline = leads.filter((l) => l.status === 'aberto' || !l.status)

  let totalPonderado = 0
  const porVendedor = {}

  for (const lead of pipeline) {
    const prob = PROBABILIDADES_ETAPA[lead.etapa] ?? 0
    const valor = (lead.valorContrato ?? 0) * prob
    totalPonderado += valor

    const v = lead.vendedorId ?? 'desconhecido'
    porVendedor[v] = (porVendedor[v] ?? 0) + valor
  }

  return { totalPonderado, porVendedor }
}

// ─── Velocidade ───────────────────────────────────────────────────────────────

export function calcularVelocidade(leads) {
  function media(arr) { return Math.round(mediaArray(arr) * 10) / 10 }

  // dataCriacao → dataQualificacao
  const t1 = leads
    .filter((l) => l.dataQualificacao && l.dataCriacao)
    .map((l) => (tsToDate(l.dataQualificacao) - tsToDate(l.dataCriacao)) / 86400000)
    .filter((v) => v >= 0)

  // dataQualificacao → dataNegociacao
  const t2 = leads
    .filter((l) => l.dataNegociacao && l.dataQualificacao)
    .map((l) => (tsToDate(l.dataNegociacao) - tsToDate(l.dataQualificacao)) / 86400000)
    .filter((v) => v >= 0)

  // dataNegociacao → dataGanho
  const t3 = leads
    .filter((l) => l.status === 'ganho' && l.dataGanho && l.dataNegociacao)
    .map((l) => (tsToDate(l.dataGanho) - tsToDate(l.dataNegociacao)) / 86400000)
    .filter((v) => v >= 0)

  // dataCriacao → dataGanho (ciclo total)
  const t4 = leads
    .filter((l) => l.status === 'ganho' && l.dataGanho && l.dataCriacao)
    .map((l) => (tsToDate(l.dataGanho) - tsToDate(l.dataCriacao)) / 86400000)
    .filter((v) => v >= 0)

  // Média de ações até ganhar
  const acoesPorLeadGanho = leads
    .filter((l) => l.status === 'ganho' && l.totalAcoes != null)
    .map((l) => l.totalAcoes)

  return {
    mediaLeadParaQualificacao:  media(t1),
    mediaQualificacaoParaNegociacao: media(t2),
    mediaNegociacaoParaGanho:   media(t3),
    mediaCicloTotal:            media(t4),
    mediaAcoesAteGanhar:        Math.round(mediaArray(acoesPorLeadGanho) * 10) / 10,
    amostras: { t1: t1.length, t2: t2.length, t3: t3.length, t4: t4.length },
  }
}

// ─── Rankings ─────────────────────────────────────────────────────────────────

export function calcularRankings(leads, acoesLog) {
  // Mais ganhos
  const ganhosPorV = agruparPor(leads.filter((l) => l.status === 'ganho'), 'vendedorId')

  // Mais ações (de acoesLog)
  const acoesPorV = agruparPor(acoesLog, 'vendedorId')

  // Mais propostas enviadas
  const propostasPorV = agruparPor(
    acoesLog.filter((a) => a.tipo === 'proposta' && a.resultado === 'enviada'),
    'vendedorId'
  )

  // Maior conversão (ganhos / fechados)
  const conv = {}
  for (const lead of leads) {
    const v = lead.vendedorId ?? 'desconhecido'
    if (!conv[v]) conv[v] = { g: 0, f: 0 }
    if (lead.status === 'ganho')   { conv[v].g++; conv[v].f++ }
    if (lead.status === 'perdido') conv[v].f++
  }
  const conversaoPorV = Object.fromEntries(
    Object.entries(conv).map(([v, { g, f }]) => [v, f > 0 ? Math.round((g / f) * 100) : 0])
  )

  // Mais contas de luz recebidas
  const contaLuzPorV = agruparPor(leads.filter((l) => l.anexoContaLuz), 'vendedorId')

  return { ganhosPorV, acoesPorV, propostasPorV, conversaoPorV, contaLuzPorV }
}

// ─── Gráficos — dados brutos ──────────────────────────────────────────────────

export function dadosGraficos(leads, acoesLog) {
  const abertos = leads.filter((l) => l.status === 'aberto' || !l.status)

  const porEtapa = [
    { label: 'Lead',         valor: abertos.filter((l) => l.etapa === 'lead').length,         cor: '#6b7280' },
    { label: 'Qualificação', valor: abertos.filter((l) => l.etapa === 'qualificacao').length,  cor: '#d97706' },
    { label: 'Negociação',   valor: abertos.filter((l) => l.etapa === 'negociacao').length,    cor: '#1a73e8' },
    { label: 'Ganho',        valor: leads.filter((l) => l.status === 'ganho').length,          cor: '#059669' },
    { label: 'Perdido',      valor: leads.filter((l) => l.status === 'perdido').length,        cor: '#dc2626' },
  ]

  const temp = [
    { label: 'Frio',  valor: leads.filter((l) => l.classificacao === 'frio').length,  cor: '#93c5fd' },
    { label: 'Morno', valor: leads.filter((l) => l.classificacao === 'morno').length, cor: '#fcd34d' },
    { label: 'Quente',valor: leads.filter((l) => l.classificacao === 'quente').length,cor: '#f97316' },
  ]

  const LABELS_MOTIVOS = {
    preco: 'Preço', concorrente: 'Concorrente', sem_interesse: 'Sem interesse',
    sem_credito: 'Sem crédito', imovel_proprio: 'Imóvel não próprio',
    nao_retornou: 'Não retornou', outro: 'Outro',
  }
  const cores = ['#1a73e8','#059669','#d97706','#dc2626','#9333ea','#0891b2','#6b7280']
  const perdidos = leads.filter((l) => l.status === 'perdido')
  const motivoMap = agruparPor(perdidos, 'motivoPerda')
  const motivos = Object.entries(motivoMap).map(([k, v], i) => ({
    label: LABELS_MOTIVOS[k] ?? k, valor: v, cor: cores[i % cores.length],
  }))

  const hoje = new Date()
  const diasLabels = []
  const cadastrosPorDia = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date(hoje); d.setDate(d.getDate() - i)
    const str = d.toISOString().slice(0, 10)
    diasLabels.push(str.slice(5))
    cadastrosPorDia.push(leads.filter((l) => {
      const c = tsToDate(l.dataCriacao)
      return c && c.toISOString().slice(0, 10) === str
    }).length)
  }

  const fechamentosPorDia = diasLabels.map((_, i) => {
    const d = new Date(hoje); d.setDate(d.getDate() - (13 - i))
    const str = d.toISOString().slice(0, 10)
    return leads.filter((l) => l.status === 'ganho' && l.dataFechamento === str).length
  })

  const cidadeMap = agruparPor(leads, 'cidade')
  const porCidade = Object.entries(cidadeMap)
    .sort(([, a], [, b]) => b - a).slice(0, 8)
    .map(([label, valor], i) => ({ label, valor, cor: cores[i % cores.length] }))

  return { porEtapa, temp, motivos, porCidade, diasLabels, cadastrosPorDia, fechamentosPorDia }
}
