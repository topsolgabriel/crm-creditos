import { ref, uploadBytesResumable, getDownloadURL, listAll } from 'firebase/storage'
import { doc, updateDoc } from 'firebase/firestore'
import { storage, db } from '../firebase/config'
import { gravarHistorico } from '../utils/auditLog'
import { TIPOS_ANEXO_LABELS } from '../constants'

// Campo de flag no lead por tipo de anexo
const FLAG_POR_TIPO = {
  conta_luz:         'anexoContaLuz',
  documento_pessoal: 'anexoDocumentoPessoal',
  termo_adesao:      'anexoTermoAdesao',
}

/**
 * Faz upload de um arquivo para Storage e seta a flag no lead.
 * @param {string}   leadId
 * @param {string}   tipo    — chave de TIPOS_ANEXO
 * @param {File}     file
 * @param {Function} onProgress  — (pct: number) => void
 * @returns Promise<{ path, url }>
 */
export function uploadAnexo(leadId, tipo, file, onProgress) {
  return new Promise((resolve, reject) => {
    const path = `leads/${leadId}/docs/${tipo}_${Date.now()}_${file.name}`
    const storageRef = ref(storage, path)
    const task = uploadBytesResumable(storageRef, file)

    task.on(
      'state_changed',
      (snap) => onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      reject,
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref)
          const flag = FLAG_POR_TIPO[tipo]
          if (flag) {
            await updateDoc(doc(db, 'leads', leadId), { [flag]: true })
          }
          resolve({ path, url })
        } catch (err) {
          reject(err)
        }
      },
    )
  })
}

/**
 * Lista arquivos do Storage do lead.
 * @returns Promise<Array<{ nome, path, url }>>
 */
export async function listarAnexos(leadId) {
  try {
    const folderRef = ref(storage, `leads/${leadId}/docs`)
    const { items } = await listAll(folderRef)
    const urls = await Promise.all(items.map(getDownloadURL))
    return items.map((item, i) => ({ nome: item.name, path: item.fullPath, url: urls[i] }))
  } catch {
    return []
  }
}
