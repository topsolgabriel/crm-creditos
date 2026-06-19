import { doc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { gravarHistorico } from '../utils/auditLog'
import { STATUS_LEAD } from '../constants'

export async function marcarGanho(leadId, { dataFechamento, observacoes }, autorId) {
  if (!dataFechamento) throw new Error('dataFechamento é obrigatório')

  await updateDoc(doc(db, 'leads', leadId), {
    status: STATUS_LEAD.GANHO,
    dataFechamento,
    observacoesFechamento: observacoes?.trim() || null,
    proximaAcao: null,
    dataProximaAcao: null,
    dataGanho: serverTimestamp(),
  })

  await gravarHistorico(leadId, {
    tipo: 'ganho',
    campo: 'status',
    valorAnterior: STATUS_LEAD.ABERTO,
    valorNovo: STATUS_LEAD.GANHO,
    autorId,
  })
}

export async function marcarPerdido(leadId, { motivoPerda, observacoes }, autorId) {
  if (!motivoPerda) throw new Error('motivoPerda é obrigatório')

  await updateDoc(doc(db, 'leads', leadId), {
    status: STATUS_LEAD.PERDIDO,
    motivoPerda,
    observacoesFechamento: observacoes?.trim() || null,
    proximaAcao: null,
    dataProximaAcao: null,
    dataPerdido: serverTimestamp(),
  })

  await gravarHistorico(leadId, {
    tipo: 'perdido',
    campo: 'status',
    valorAnterior: STATUS_LEAD.ABERTO,
    valorNovo: STATUS_LEAD.PERDIDO,
    autorId,
  })
}

export async function reabrirPerdido(leadId, { justificativa }, autorId) {
  if (!justificativa?.trim()) throw new Error('Justificativa é obrigatória para reabrir')

  await updateDoc(doc(db, 'leads', leadId), {
    status: STATUS_LEAD.ABERTO,
    motivoPerda: null,
    dataPerdido: null,
  })

  await gravarHistorico(leadId, {
    tipo: 'reaberto',
    campo: 'status',
    valorAnterior: STATUS_LEAD.PERDIDO,
    valorNovo: STATUS_LEAD.ABERTO,
    autorId,
  })
}
