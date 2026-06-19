import { doc, updateDoc, serverTimestamp, addDoc, collection, increment } from 'firebase/firestore'
import { db } from '../firebase/config'
import { gravarHistorico } from '../utils/auditLog'

/**
 * Registra uma ação completa no lead:
 * - Valida comentário obrigatório em negociação
 * - Grava em leads/{id}/acoes
 * - Atualiza ultimoContato (e proximaAcao/dataProximaAcao se informado)
 * - Grava no histórico de auditoria
 *
 * @param {string} leadId
 * @param {{ tipo, resultado, comentario, etapa }} dados
 * @param {string} autorId
 * @param {{ acao: string, data: string }|null} proximaAcaoAplicar
 */
export async function registrarAcaoCompleta(leadId, dados, autorId, proximaAcaoAplicar) {
  const { tipo, resultado, comentario, etapa } = dados

  if (!tipo)      throw new Error('tipo é obrigatório')
  if (!resultado) throw new Error('resultado é obrigatório')
  if (etapa === 'negociacao' && !comentario?.trim()) {
    throw new Error('Em negociação o comentário é obrigatório')
  }

  await addDoc(collection(db, 'leads', leadId, 'acoes'), {
    tipo,
    resultado,
    comentario: comentario?.trim() || null,
    vendedorId: autorId,
    criadoEm: serverTimestamp(),
  })

  // Log desnormalizado para analytics sem leitura de subcoleções
  await addDoc(collection(db, 'acoes_log'), {
    leadId,
    vendedorId: autorId,
    tipo,
    resultado,
    criadoEm: serverTimestamp(),
  })

  const updates = { ultimoContato: serverTimestamp(), totalAcoes: increment(1) }
  if (proximaAcaoAplicar) {
    updates.proximaAcao     = proximaAcaoAplicar.acao
    updates.dataProximaAcao = proximaAcaoAplicar.data
  }
  await updateDoc(doc(db, 'leads', leadId), updates)

  await gravarHistorico(leadId, {
    tipo: 'acao_registrada',
    campo: 'acao',
    valorAnterior: null,
    valorNovo: { tipo, resultado, comentario: comentario || null },
    autorId,
  })
}

/**
 * Atualiza apenas proximaAcao e dataProximaAcao (reagendamento).
 */
export async function reagendar(leadId, { proximaAcao, dataProximaAcao }, autorId) {
  if (!proximaAcao || !dataProximaAcao) throw new Error('Próxima ação e data são obrigatórias')

  await updateDoc(doc(db, 'leads', leadId), { proximaAcao, dataProximaAcao })

  await gravarHistorico(leadId, {
    tipo: 'reagendamento',
    campo: 'dataProximaAcao',
    valorAnterior: null,
    valorNovo: { proximaAcao, dataProximaAcao },
    autorId,
  })
}
