import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { listarLeads } from '../services/leads'
import { FormCriarLead, FormQualificacao, FormNegociacao } from '../components/LeadForm'
import WhatsAppButton from '../components/WhatsAppButton'
import { ETAPAS_LABELS, CLASSIFICACOES_LABELS, ORIGENS_LABELS } from '../constants'
import { formatarTelefone } from '../utils/telefone'

export default function Dashboard() {
  const { usuario, logout } = useAuth()
  const [leads, setLeads] = useState([])
  const [view, setView] = useState('lista') // 'lista' | 'novo' | {acao: 'qualificacao'|'negociacao', leadId}
  const [mensagem, setMensagem] = useState('')

  function carregarLeads() {
    listarLeads({ role: usuario.role, uid: usuario.uid }).then(setLeads)
  }

  useEffect(() => { carregarLeads() }, [])

  function aoSucessoCriar(id) {
    setMensagem(`Lead criado com sucesso (id: ${id})`)
    setView('lista')
    carregarLeads()
  }

  function aoSucessoMover() {
    setMensagem('Etapa atualizada com sucesso!')
    setView('lista')
    carregarLeads()
  }

  return (
    <div style={s.page}>
      <header style={s.header}>
        <strong>CRM Créditos</strong>
        <span style={{ fontSize: '13px' }}>
          {usuario.nome} ({usuario.role})
        </span>
        <button onClick={logout} style={s.logoutBtn}>Sair</button>
      </header>

      <main style={s.main}>
        {mensagem && (
          <div style={s.alerta}>
            {mensagem}
            <button onClick={() => setMensagem('')} style={{ marginLeft: 8, cursor: 'pointer' }}>✕</button>
          </div>
        )}

        {view === 'lista' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0 }}>Leads</h2>
              <button onClick={() => setView('novo')} style={s.btnPrimario}>+ Novo lead</button>
            </div>
            <LeadTabela
              leads={leads}
              onMoverQualificacao={(id) => setView({ acao: 'qualificacao', leadId: id })}
              onMoverNegociacao={(id) => setView({ acao: 'negociacao', leadId: id })}
            />
          </>
        )}

        {view === 'novo' && (
          <div>
            <button onClick={() => setView('lista')} style={s.btnVoltar}>← Voltar</button>
            <FormCriarLead onSucesso={aoSucessoCriar} onErro={(m) => setMensagem(`Erro: ${m}`)} />
          </div>
        )}

        {view?.acao === 'qualificacao' && (
          <div>
            <button onClick={() => setView('lista')} style={s.btnVoltar}>← Voltar</button>
            <FormQualificacao leadId={view.leadId} onSucesso={aoSucessoMover} onErro={(m) => setMensagem(`Erro: ${m}`)} />
          </div>
        )}

        {view?.acao === 'negociacao' && (
          <div>
            <button onClick={() => setView('lista')} style={s.btnVoltar}>← Voltar</button>
            <FormNegociacao leadId={view.leadId} onSucesso={aoSucessoMover} onErro={(m) => setMensagem(`Erro: ${m}`)} />
          </div>
        )}
      </main>
    </div>
  )
}

function LeadTabela({ leads, onMoverQualificacao, onMoverNegociacao }) {
  if (!leads.length) return <p style={{ color: '#888' }}>Nenhum lead encontrado.</p>

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={s.tabela}>
        <thead>
          <tr>
            {['Nome', 'Telefone', 'Cidade', 'Origem', 'Etapa', 'Classificação', 'Ações'].map((h) => (
              <th key={h} style={s.th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id}>
              <td style={s.td}>{lead.nome}</td>
              <td style={s.td}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {formatarTelefone(lead.telefone)}
                  <WhatsAppButton telefone={lead.telefone} nomeCliente={lead.nome} />
                </div>
              </td>
              <td style={s.td}>{lead.cidade}</td>
              <td style={s.td}>{ORIGENS_LABELS[lead.origem] ?? '—'}</td>
              <td style={s.td}>{ETAPAS_LABELS[lead.etapa]}</td>
              <td style={s.td}>{CLASSIFICACOES_LABELS[lead.classificacao] ?? '—'}</td>
              <td style={s.td}>
                {lead.etapa === 'lead' && (
                  <button style={s.btnAcao} onClick={() => onMoverQualificacao(lead.id)}>
                    → Qualificar
                  </button>
                )}
                {lead.etapa === 'qualificacao' && (
                  <button style={s.btnAcao} onClick={() => onMoverNegociacao(lead.id)}>
                    → Negociação
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const s = {
  page: { minHeight: '100vh', background: '#f9f9f9', fontFamily: 'system-ui, sans-serif' },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '12px 24px',
    background: '#1a73e8',
    color: '#fff',
  },
  main: { padding: '24px' },
  tabela: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 8, overflow: 'hidden' },
  th: { background: '#f0f0f0', padding: '10px 12px', textAlign: 'left', fontSize: '13px', fontWeight: 700 },
  td: { padding: '10px 12px', borderBottom: '1px solid #eee', fontSize: '13px', verticalAlign: 'middle' },
  btnPrimario: {
    padding: '8px 16px', background: '#1a73e8', color: '#fff',
    border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600,
  },
  btnAcao: {
    padding: '4px 10px', background: '#e8f0fe', color: '#1a73e8',
    border: '1px solid #1a73e8', borderRadius: 4, cursor: 'pointer', fontSize: '12px',
  },
  btnVoltar: {
    marginBottom: 16, background: 'none', border: 'none',
    cursor: 'pointer', color: '#1a73e8', fontSize: '14px',
  },
  logoutBtn: {
    marginLeft: 'auto', background: 'rgba(255,255,255,.2)', border: 'none',
    color: '#fff', padding: '6px 12px', borderRadius: 4, cursor: 'pointer',
  },
  alerta: {
    background: '#e6f4ea', border: '1px solid #34a853', color: '#1e7e34',
    padding: '10px 14px', borderRadius: 6, marginBottom: 16, fontSize: '13px',
    display: 'flex', alignItems: 'center',
  },
}
