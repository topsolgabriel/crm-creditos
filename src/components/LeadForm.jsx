import { useState, useEffect } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'
import { criarLead, moverParaQualificacao, moverParaNegociacao } from '../services/leads'
import {
  ORIGENS_LABELS,
  CLASSIFICACOES_LABELS,
  ETAPAS,
} from '../constants'

// ─── Criar Lead ──────────────────────────────────────────────────────────────

export function FormCriarLead({ onSucesso, onErro }) {
  const { usuario } = useAuth()
  const isAdmin = usuario?.role === 'admin'

  const [vendedores, setVendedores] = useState([])
  const [form, setForm] = useState({
    nome: '',
    telefone: '',
    cidade: '',
    origem: '',
    vendedorId: '',
    dataProximaAcao: '',
    proximaAcao: '',
    observacoes: '',
  })
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!isAdmin) return
    getDocs(query(collection(db, 'users'), where('ativo', '==', true), where('role', '==', 'vendedor')))
      .then((snap) => setVendedores(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))))
  }, [isAdmin])

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      const id = await criarLead(form, usuario.uid, usuario.role)
      onSucesso?.(id)
    } catch (err) {
      onErro?.(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={s.form}>
      <h3>Novo Lead</h3>

      <label style={s.label}>Nome *</label>
      <input style={s.input} value={form.nome} onChange={set('nome')} required />

      <label style={s.label}>Telefone *</label>
      <input style={s.input} value={form.telefone} onChange={set('telefone')} placeholder="(42) 99988-7766" required />

      <label style={s.label}>Cidade *</label>
      <input style={s.input} value={form.cidade} onChange={set('cidade')} required />

      <label style={s.label}>Origem</label>
      <select style={s.input} value={form.origem} onChange={set('origem')}>
        <option value="">— selecione —</option>
        {Object.entries(ORIGENS_LABELS).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>

      {isAdmin && (
        <>
          <label style={s.label}>Vendedor *</label>
          <select style={s.input} value={form.vendedorId} onChange={set('vendedorId')} required>
            <option value="">— selecione —</option>
            {vendedores.map((v) => (
              <option key={v.uid} value={v.uid}>{v.nome}</option>
            ))}
          </select>
        </>
      )}

      <label style={s.label}>Próxima ação</label>
      <input style={s.input} value={form.proximaAcao} onChange={set('proximaAcao')} placeholder="Ex: Ligar amanhã" />

      <label style={s.label}>Data da próxima ação *</label>
      <input style={s.input} type="date" value={form.dataProximaAcao} onChange={set('dataProximaAcao')} required />

      <label style={s.label}>Observações</label>
      <textarea style={s.input} value={form.observacoes} onChange={set('observacoes')} rows={3} />

      <button type="submit" disabled={enviando} style={s.btn}>
        {enviando ? 'Salvando…' : 'Criar lead'}
      </button>
    </form>
  )
}

// ─── Mover para Qualificação ────────────────────────────────────────────────

export function FormQualificacao({ leadId, onSucesso, onErro }) {
  const { usuario } = useAuth()
  const [form, setForm] = useState({ consumoMedio: '', classificacao: '' })
  const [enviando, setEnviando] = useState(false)
  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      await moverParaQualificacao(leadId, form, usuario.uid)
      onSucesso?.()
    } catch (err) {
      onErro?.(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={s.form}>
      <h3>Mover para Qualificação</h3>

      <label style={s.label}>Consumo médio (kWh/mês) *</label>
      <input style={s.input} type="number" min="0" value={form.consumoMedio} onChange={set('consumoMedio')} required />

      <label style={s.label}>Classificação *</label>
      <select style={s.input} value={form.classificacao} onChange={set('classificacao')} required>
        <option value="">— selecione —</option>
        {Object.entries(CLASSIFICACOES_LABELS).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>

      <button type="submit" disabled={enviando} style={s.btn}>
        {enviando ? 'Salvando…' : 'Mover para Qualificação'}
      </button>
    </form>
  )
}

// ─── Mover para Negociação ───────────────────────────────────────────────────

export function FormNegociacao({ leadId, onSucesso, onErro }) {
  const { usuario } = useAuth()
  const [form, setForm] = useState({
    economiaMensal: '',
    descontoPercentual: '',
    valorContrato: '',
    dataProximaAcao: '',
  })
  const [enviando, setEnviando] = useState(false)
  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      await moverParaNegociacao(leadId, form, usuario.uid)
      onSucesso?.()
    } catch (err) {
      onErro?.(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={s.form}>
      <h3>Mover para Negociação</h3>

      <label style={s.label}>Economia mensal estimada (R$) *</label>
      <input style={s.input} type="number" min="0" step="0.01" value={form.economiaMensal} onChange={set('economiaMensal')} required />

      <label style={s.label}>Desconto (%) *</label>
      <input style={s.input} type="number" min="0" max="100" step="0.1" value={form.descontoPercentual} onChange={set('descontoPercentual')} required />

      <label style={s.label}>Valor do contrato (R$)</label>
      <input style={s.input} type="number" min="0" step="0.01" value={form.valorContrato} onChange={set('valorContrato')} />

      <label style={s.label}>Data da próxima ação *</label>
      <input style={s.input} type="date" value={form.dataProximaAcao} onChange={set('dataProximaAcao')} required />

      <button type="submit" disabled={enviando} style={s.btn}>
        {enviando ? 'Salvando…' : 'Mover para Negociação'}
      </button>
    </form>
  )
}

// ─── Estilos inline mínimos ──────────────────────────────────────────────────

const s = {
  form: { display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '420px' },
  label: { fontSize: '13px', fontWeight: 600, marginTop: '8px' },
  input: { padding: '8px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '14px' },
  btn: {
    marginTop: '12px',
    padding: '10px',
    background: '#1a73e8',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 600,
  },
}
