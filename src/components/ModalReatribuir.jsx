import { useState, useEffect } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import Modal from './Modal'
import { useAuth } from '../contexts/AuthContext'
import { reatribuirVendedor } from '../services/leads'

export default function ModalReatribuir({ lead, onFechar, onSalvo }) {
  const { usuario } = useAuth()
  const [vendedores,   setVendedores]   = useState([])
  const [vendedorId,   setVendedorId]   = useState('')
  const [enviando,     setEnviando]     = useState(false)
  const [erro,         setErro]         = useState('')

  useEffect(() => {
    getDocs(query(collection(db, 'users'), where('ativo', '==', true), where('role', '==', 'vendedor')))
      .then((snap) => setVendedores(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await reatribuirVendedor(lead.id, vendedorId, usuario.uid)
      onSalvo?.()
      onFechar()
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Reatribuir — ${lead.nome}`} onFechar={onFechar}>
      <p style={{ fontSize: '13px', color: '#555', margin: '0 0 12px' }}>
        Lead parado há mais de 7 dias. Transfira para outro vendedor.
      </p>
      <form onSubmit={handleSubmit} style={s.form}>
        <label style={s.label}>Novo vendedor *</label>
        <select style={s.input} value={vendedorId} onChange={(e) => setVendedorId(e.target.value)} required>
          <option value="">— selecione —</option>
          {vendedores.map((v) => (
            <option key={v.uid} value={v.uid}>{v.nome}</option>
          ))}
        </select>

        {erro && <p style={s.erro}>{erro}</p>}

        <button type="submit" disabled={enviando} style={s.btn}>
          {enviando ? 'Salvando…' : 'Reatribuir lead'}
        </button>
      </form>
    </Modal>
  )
}

const s = {
  form:  { display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: '13px', fontWeight: 600, marginTop: 4 },
  input: { padding: '9px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: '14px' },
  btn:   { marginTop: 8, padding: '12px', background: '#9333ea', color: '#fff',
           border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '15px' },
  erro:  { color: '#dc2626', fontSize: '13px', margin: 0 },
}
