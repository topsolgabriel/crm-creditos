import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'

/**
 * Grava um registro no subcoleção `historico` de um lead.
 *
 * @param {string} leadId
 * @param {object} params
 * @param {string} params.tipo        - ex: 'criacao', 'campo_alterado', 'etapa_alterada', 'reatribuicao'
 * @param {string} params.campo       - nome do campo alterado (null para criação)
 * @param {*}      params.valorAnterior
 * @param {*}      params.valorNovo
 * @param {string} params.autorId     - uid do usuário que fez a ação
 */
export async function gravarHistorico(leadId, { tipo, campo = null, valorAnterior = null, valorNovo = null, autorId }) {
  if (!leadId || !autorId) throw new Error('gravarHistorico: leadId e autorId são obrigatórios')

  const ref = collection(db, 'leads', leadId, 'historico')
  await addDoc(ref, {
    tipo,
    campo,
    valorAnterior,
    valorNovo,
    autorId,
    criadoEm: serverTimestamp(),
  })
}

/**
 * Compara dois objetos e grava um registro de historico para cada campo
 * que mudou. Ignora campos internos (_skipAudit).
 */
export async function gravarDiferencas(leadId, autorId, antes, depois, camposIgnorados = []) {
  const ignorar = new Set(['dataCriacao', 'ultimoContato', ...camposIgnorados])
  const promessas = []

  for (const campo of Object.keys(depois)) {
    if (ignorar.has(campo)) continue
    const vAntes = antes?.[campo] ?? null
    const vDepois = depois[campo] ?? null
    if (JSON.stringify(vAntes) !== JSON.stringify(vDepois)) {
      promessas.push(
        gravarHistorico(leadId, {
          tipo: 'campo_alterado',
          campo,
          valorAnterior: vAntes,
          valorNovo: vDepois,
          autorId,
        })
      )
    }
  }

  await Promise.all(promessas)
}
