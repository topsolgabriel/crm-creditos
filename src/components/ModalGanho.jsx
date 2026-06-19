import { useState } from 'react'
import Modal from './Modal'
import { useAuth } from '../contexts/AuthContext'
import { marcarGanho } from '../services/fechamento'
import { uploadAnexo } from '../services/documentos'
import { TIPOS_ANEXO, TIPOS_ANEXO_LABELS } from '../constants'

const TIPOS_ORDENADOS = [
  TIPOS_ANEXO.CONTA_LUZ,
  TIPOS_ANEXO.DOCUMENTO_PESSOAL,
  TIPOS_ANEXO.TERMO_ADESAO,
]

function obterFlagLead(lead, tipo) {
  if (tipo === 'conta_luz')         return !!lead.anexoContaLuz
  if (tipo === 'documento_pessoal') return !!lead.anexoDocumentoPessoal
  if (tipo === 'termo_adesao')      return !!lead.anexoTermoAdesao
  return false
}

export default function ModalGanho({ lead, onFechar, onSalvo }) {
  const { usuario } = useAuth()

  // progresso de upload por tipo: { [tipo]: number | 'done' | 'erro' }
  const [progresso, setProgresso] = useState(() =>
    Object.fromEntries(TIPOS_ORDENADOS.map((t) => [t, obterFlagLead(lead, t) ? 'done' : null]))
  )
  const [dataFechamento, setDataFechamento] = useState(new Date().toISOString().slice(0, 10))
  const [observacoes,    setObservacoes]    = useState('')
  const [enviando,       setEnviando]       = useState(false)
  const [erro,           setErro]           = useState('')

  const todosAnexados = TIPOS_ORDENADOS.every((t) => progresso[t] === 'done')

  async function handleFile(tipo, file) {
    if (!file) return
    setProgresso((p) => ({ ...p, [tipo]: 0 }))
    try {
      await uploadAnexo(lead.id, tipo, file, (pct) =>
        setProgresso((p) => ({ ...p, [tipo]: pct }))
      )
      setProgresso((p) => ({ ...p, [tipo]: 'done' }))
    } catch (err) {
      setProgresso((p) => ({ ...p, [tipo]: 'erro' }))
      setErro(`Erro ao enviar ${TIPOS_ANEXO_LABELS[tipo]}: ${err.message}`)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!todosAnexados) { setErro('Envie todos os 3 documentos antes de marcar como Ganho.'); return }
    setErro('')
    setEnviando(true)
    try {
      await marcarGanho(lead.id, { dataFechamento, observacoes }, usuario.uid)
      onSalvo?.()
      onFechar()
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Marcar Ganho — ${lead.nome}`} onFechar={onFechar}>
      <form onSubmit={handleSubmit} style={s.form}>
        <p style={s.instrucao}>Envie os 3 documentos obrigatórios antes de confirmar.</p>

        {TIPOS_ORDENADOS.map((tipo) => {
          const pct = progresso[tipo]
          const feito = pct === 'done'
          const erro_ = pct === 'erro'
          const carregando = typeof pct === 'number'

          return (
            <div key={tipo} style={{ ...s.docItem, ...(feito ? s.docFeit : {}) }}>
              <span style={s.docLabel}>
                {feito ? '✅' : erro_ ? '❌' : '📄'} {TIPOS_ANEXO_LABELS[tipo]}
              </span>

              {!feito && (
                <label style={s.btnUpload}>
                  {carregando ? `${pct}%` : 'Selecionar arquivo'}
                  <input
                    type="file" hidden
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFile(tipo, e.target.files[0])}
                    disabled={carregando}
                  />
                </label>
              )}

              {carregando && (
                <div style={s.barraWrap}>
                  <div style={{ ...s.barraFill, width: `${pct}%` }} />
                </div>
              )}
            </div>
          )
        })}

        <label style={s.label}>Data de fechamento *</label>
        <input
          style={s.input} type="date" value={dataFechamento}
          onChange={(e) => setDataFechamento(e.target.value)} required
        />

        <label style={s.label}>Observações finais</label>
        <textarea
          style={{ ...s.input, resize: 'vertical' }} rows={2}
          value={observacoes} onChange={(e) => setObservacoes(e.target.value)}
          placeholder="Ex: cliente solicitou início em julho"
        />

        {erro && <p style={s.erro}>{erro}</p>}

        <button
          type="submit"
          disabled={enviando || !todosAnexados}
          style={{ ...s.btn, opacity: !todosAnexados ? .4 : 1 }}
        >
          {enviando ? 'Salvando…' : '✅ Confirmar Ganho'}
        </button>
      </form>
    </Modal>
  )
}

const s = {
  form:      { display: 'flex', flexDirection: 'column', gap: 10 },
  instrucao: { fontSize: '13px', color: '#6b7280', margin: 0 },
  docItem:   { padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 8,
               display: 'flex', flexDirection: 'column', gap: 6 },
  docFeit:   { borderColor: '#6ee7b7', background: '#f0fdf4' },
  docLabel:  { fontSize: '13px', fontWeight: 600 },
  btnUpload: { display: 'inline-block', padding: '6px 12px', background: '#eff6ff', color: '#1a73e8',
               border: '1px solid #bfdbfe', borderRadius: 6, cursor: 'pointer', fontSize: '12px' },
  barraWrap: { height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' },
  barraFill: { height: '100%', background: '#1a73e8', transition: 'width .2s' },
  label:     { fontSize: '13px', fontWeight: 600, marginTop: 2 },
  input:     { padding: '9px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: '14px' },
  btn:       { marginTop: 4, padding: '12px', background: '#059669', color: '#fff',
               border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '15px' },
  erro:      { color: '#dc2626', fontSize: '13px', margin: 0 },
}
