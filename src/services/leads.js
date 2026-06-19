import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import { normalizarTelefone } from '../utils/telefone'
import { gravarHistorico, gravarDiferencas } from '../utils/auditLog'
import { ETAPAS, STATUS_LEAD } from '../constants'

// ─── Helpers ────────────────────────────────────────────────────────────────

function validarCamposObrigatorios(dados, campos) {
  const faltando = campos.filter((c) => {
    const v = dados[c]
    return v === undefined || v === null || v === ''
  })
  if (faltando.length > 0) {
    throw new Error(`Campos obrigatórios ausentes: ${faltando.join(', ')}`)
  }
}

async function verificarDuplicadoTelefone(telefoneNormalizado, leadIdIgnorar = null) {
  const q = query(collection(db, 'leads'), where('telefone', '==', telefoneNormalizado))
  const snap = await getDocs(q)
  for (const d of snap.docs) {
    if (d.id !== leadIdIgnorar) {
      throw new Error(`Já existe um lead com o telefone ${telefoneNormalizado}`)
    }
  }
}

// ─── Criar lead ─────────────────────────────────────────────────────────────

/**
 * @param {object} dados  Campos do formulário (telefone ainda pode estar formatado)
 * @param {string} autorId  uid do usuário que está criando
 * @param {string} role    'admin' | 'vendedor'
 */
export async function criarLead(dados, autorId, role) {
  validarCamposObrigatorios(dados, ['nome', 'telefone', 'cidade', 'dataProximaAcao'])

  const vendedorId = role === 'admin' ? dados.vendedorId : autorId
  if (!vendedorId) throw new Error('vendedorId é obrigatório')

  const telefone = normalizarTelefone(dados.telefone)
  if (!telefone) throw new Error('Telefone inválido')

  await verificarDuplicadoTelefone(telefone)

  const payload = {
    nome: dados.nome.trim(),
    telefone,
    cidade: dados.cidade.trim(),
    vendedorId,
    origem: dados.origem || null,
    etapa: ETAPAS.LEAD,
    classificacao: null,
    consumoMedio: null,
    valorContrato: null,
    economiaMensal: null,
    descontoPercentual: null,
    proximaAcao: dados.proximaAcao || null,
    dataProximaAcao: dados.dataProximaAcao,
    ultimoContato: null,
    status: STATUS_LEAD.ABERTO,
    observacoes: dados.observacoes || null,
    dataCriacao: serverTimestamp(),
  }

  const ref = await addDoc(collection(db, 'leads'), payload)

  await gravarHistorico(ref.id, {
    tipo: 'criacao',
    campo: null,
    valorAnterior: null,
    valorNovo: payload,
    autorId,
  })

  return ref.id
}

// ─── Mover para Qualificação ────────────────────────────────────────────────

export async function moverParaQualificacao(leadId, dados, autorId) {
  validarCamposObrigatorios(dados, ['consumoMedio', 'classificacao'])

  const leadRef = doc(db, 'leads', leadId)
  const snap = await getDoc(leadRef)
  if (!snap.exists()) throw new Error('Lead não encontrado')

  const antes = snap.data()
  if (antes.etapa !== ETAPAS.LEAD) {
    throw new Error(`Lead já está na etapa ${antes.etapa}`)
  }

  const updates = {
    etapa: ETAPAS.QUALIFICACAO,
    consumoMedio: Number(dados.consumoMedio),
    classificacao: dados.classificacao,
    dataQualificacao: serverTimestamp(),
  }

  await updateDoc(leadRef, updates)
  await gravarDiferencas(leadId, autorId, antes, { ...antes, ...updates })

  return leadId
}

// ─── Mover para Negociação ──────────────────────────────────────────────────

export async function moverParaNegociacao(leadId, dados, autorId) {
  validarCamposObrigatorios(dados, ['economiaMensal', 'descontoPercentual', 'dataProximaAcao'])

  const leadRef = doc(db, 'leads', leadId)
  const snap = await getDoc(leadRef)
  if (!snap.exists()) throw new Error('Lead não encontrado')

  const antes = snap.data()
  if (antes.etapa !== ETAPAS.QUALIFICACAO) {
    throw new Error(`Lead precisa estar em qualificação para ir a negociação`)
  }

  const updates = {
    etapa: ETAPAS.NEGOCIACAO,
    economiaMensal: Number(dados.economiaMensal),
    descontoPercentual: Number(dados.descontoPercentual),
    dataProximaAcao: dados.dataProximaAcao,
    valorContrato: dados.valorContrato ? Number(dados.valorContrato) : antes.valorContrato,
    dataNegociacao: serverTimestamp(),
  }

  await updateDoc(leadRef, updates)
  await gravarDiferencas(leadId, autorId, antes, { ...antes, ...updates })

  return leadId
}

// ─── Atualizar campos gerais ────────────────────────────────────────────────

export async function atualizarLead(leadId, dados, autorId) {
  const leadRef = doc(db, 'leads', leadId)
  const snap = await getDoc(leadRef)
  if (!snap.exists()) throw new Error('Lead não encontrado')

  const antes = snap.data()

  // Normaliza telefone se veio alterado
  if (dados.telefone && dados.telefone !== antes.telefone) {
    dados.telefone = normalizarTelefone(dados.telefone)
    await verificarDuplicadoTelefone(dados.telefone, leadId)
  }

  // Remove campos de controle que não podem ser editados por aqui
  const camposProtegidos = ['etapa', 'dataCriacao', 'status', 'vendedorId']
  camposProtegidos.forEach((c) => delete dados[c])

  await updateDoc(leadRef, dados)
  await gravarDiferencas(leadId, autorId, antes, { ...antes, ...dados })
}

// ─── Reatribuir vendedor (somente admin) ────────────────────────────────────

export async function reatribuirVendedor(leadId, novoVendedorId, autorId) {
  if (!novoVendedorId) throw new Error('novoVendedorId é obrigatório')

  const leadRef = doc(db, 'leads', leadId)
  const snap = await getDoc(leadRef)
  if (!snap.exists()) throw new Error('Lead não encontrado')

  const antes = snap.data()
  const vendedorAnterior = antes.vendedorId

  await updateDoc(leadRef, { vendedorId: novoVendedorId })

  await gravarHistorico(leadId, {
    tipo: 'reatribuicao',
    campo: 'vendedorId',
    valorAnterior: vendedorAnterior,
    valorNovo: novoVendedorId,
    autorId,
  })
}

// ─── Registrar ação ──────────────────────────────────────────────────────────

export async function registrarAcao(leadId, { tipo, comentario }, autorId) {
  if (!tipo) throw new Error('tipo da ação é obrigatório')

  const acoesRef = collection(db, 'leads', leadId, 'acoes')
  await addDoc(acoesRef, {
    tipo,
    comentario: comentario || null,
    vendedorId: autorId,
    criadoEm: serverTimestamp(),
  })

  // Atualiza ultimoContato no lead
  await updateDoc(doc(db, 'leads', leadId), {
    ultimoContato: serverTimestamp(),
  })
}

// ─── Buscar lead por id ──────────────────────────────────────────────────────

export async function buscarLead(leadId) {
  const snap = await getDoc(doc(db, 'leads', leadId))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

// ─── Listar leads ────────────────────────────────────────────────────────────

export async function listarLeads({ role, uid, etapa = null } = {}) {
  const constraints = []

  if (role === 'vendedor') {
    constraints.push(where('vendedorId', '==', uid))
  }
  if (etapa) {
    constraints.push(where('etapa', '==', etapa))
  }

  const q = query(collection(db, 'leads'), ...constraints)
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}
