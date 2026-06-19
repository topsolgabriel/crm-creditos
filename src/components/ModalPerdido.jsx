import { useState } from 'react'
import Modal from './Modal'
import { useAuth } from '../contexts/AuthContext'
import { marcarPerdido, reabrirPerdido } from '../services/fechamento'
import { MOTIVOS_PERDA_LABELS } from '../constants'

export function ModalMarcarPerdido({ lead, onFechar, onSalvo }) {
  const { usuario } = useAuth()
  const [motivoPerda, setMotivoPerda] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [enviando,    setEnviando]    = useState(false)
  const [erro,        setErro]        = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await marcarPerdido(lead.id, { motivoPerda, observacoes }, usuario.uid)
      onSalvo?.()
      onFechar()
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Marcar Perdido — ${lead.nome}`} onFechar={onFechar}>
      <form onSubmit={handleSubmit} style={s.form}>
        <label style={s.label}>Motivo da perda *</label>
        <select style={s.input} value={motivoPerda} onChange={(e) => setMotivoPerda(e.target.value)} required>
          <option value="">— selecione —</option>
          {Object.entries(MOTIVOS_PERDA_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>

        <label style={s.label}>Observações</label>
        <textarea
          style={{ ...s.input, resize: 'vertical' }} rows={2}
          value={observacoes} onChange={(e) => setObservacoes(e.target.value)}
          placeholder="Ex: cliente escolheu concorrente por preço"
        />

        {erro && <p style={s.erro}>{erro}</p>}

        <button type="submit" disabled={enviando} style={{ ...s.btn, background: '#dc2626' }}>
          {enviando ? 'Salvando…' : '❌ Confirmar Perda'}
        </button>
      </form>
    </Modal>
  )
}

export function ModalReabrirPerdido({ lead, onFechar, onSalvo }) {
  const { usuario } = useAuth()
  const [justificativa, setJustificativa] = useState('')
  const [enviando,      setEnviando]      = useState(false)
  const [erro,          setErro]          = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await reabrirPerdido(lead.id, { justificativa }, usuario.uid)
      onSalvo?.()
      onFechar()
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Reabrir Lead — ${lead.nome}`} onFechar={onFechar}>
      <form onSubmit={handleSubmit} style={s.form}>
        <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>
          Motivo anterior: <strong>{MOTIVOS_PERDA_LABELS[lead.motivoPerda] ?? lead.motivoPerda}</strong>
        </p>

        <label style={s.label}>Justificativa para reabrir *</label>
        <textarea
          style={{ ...s.input, resize: 'vertical' }} rows={3}
          value={justificativa} onChange={(e) => setJustificativa(e.target.value)}
          placeholder="Ex: cliente voltou a entrar em contato"
          required
        />

        {erro && <p style={s.erro}>{erro}</p>}

        <button type="submit" disabled={enviando} style={{ ...s.btn, background: '#1a73e8' }}>
          {enviando ? 'Salvando…' : '🔄 Reabrir Lead'}
        </button>
      </form>
    </Modal>
  )
}

const s = {
  form:  { display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: '13px', fontWeight: 600, marginTop: 4 },
  input: { padding: '9px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: '14px' },
  btn:   { marginTop: 8, padding: '12px', color: '#fff',
           border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '15px' },
  erro:  { color: '#dc2626', fontSize: '13px', margin: 0 },
}
