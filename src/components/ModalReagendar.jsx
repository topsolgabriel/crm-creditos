import { useState } from 'react'
import Modal from './Modal'
import { useAuth } from '../contexts/AuthContext'
import { reagendar } from '../services/acoes'

export default function ModalReagendar({ lead, onFechar, onSalvo }) {
  const { usuario } = useAuth()
  const [proximaAcao,     setProximaAcao]     = useState(lead.proximaAcao     ?? '')
  const [dataProximaAcao, setDataProximaAcao] = useState(lead.dataProximaAcao ?? '')
  const [enviando,        setEnviando]        = useState(false)
  const [erro,            setErro]            = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await reagendar(lead.id, { proximaAcao, dataProximaAcao }, usuario.uid)
      onSalvo?.()
      onFechar()
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Reagendar — ${lead.nome}`} onFechar={onFechar}>
      <form onSubmit={handleSubmit} style={s.form}>
        <label style={s.label}>Próxima ação *</label>
        <input
          style={s.input}
          value={proximaAcao}
          onChange={(e) => setProximaAcao(e.target.value)}
          placeholder="Ex: Ligar para confirmar interesse"
          required
        />

        <label style={s.label}>Data *</label>
        <input
          style={s.input}
          type="date"
          value={dataProximaAcao}
          onChange={(e) => setDataProximaAcao(e.target.value)}
          required
        />

        {erro && <p style={s.erro}>{erro}</p>}

        <button type="submit" disabled={enviando} style={s.btn}>
          {enviando ? 'Salvando…' : 'Confirmar reagendamento'}
        </button>
      </form>
    </Modal>
  )
}

const s = {
  form:  { display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: '13px', fontWeight: 600, marginTop: 4 },
  input: { padding: '9px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: '14px' },
  btn:   { marginTop: 8, padding: '12px', background: '#1a73e8', color: '#fff',
           border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '15px' },
  erro:  { color: '#dc2626', fontSize: '13px', margin: 0 },
}
