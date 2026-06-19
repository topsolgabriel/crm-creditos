import { useEffect, useState, useCallback, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { listarLeads } from '../services/leads'
import Modal from '../components/Modal'
import CardLead from '../components/CardLead'
import ModalAcao from '../components/ModalAcao'
import ModalReagendar from '../components/ModalReagendar'
import ModalReatribuir from '../components/ModalReatribuir'
import { FormQualificacao, FormNegociacao } from '../components/LeadForm'
import { ETAPAS, ETAPAS_LABELS } from '../constants'

const COLUNAS = [ETAPAS.LEAD, ETAPAS.QUALIFICACAO, ETAPAS.NEGOCIACAO]
const COLUNAS_COR = {
  [ETAPAS.LEAD]:         '#6b7280',
  [ETAPAS.QUALIFICACAO]: '#d97706',
  [ETAPAS.NEGOCIACAO]:   '#1a73e8',
}

export default function Kanban() {
  const { usuario } = useAuth()
  const [leads,           setLeads]           = useState([])
  const [carregando,      setCarregando]       = useState(true)
  const [dragSobre,       setDragSobre]        = useState(null)  // coluna com drag-over
  const [modalAcao,       setModalAcao]        = useState(null)
  const [modalReagendar,  setModalReagendar]   = useState(null)
  const [modalReatribuir, setModalReatribuir]  = useState(null)
  const [modalAvancar,    setModalAvancar]     = useState(null)  // { lead, paraEtapa }
  const dragLeadRef = useRef(null)

  const carregar = useCallback(() => {
    setCarregando(true)
    listarLeads({ role: usuario.role, uid: usuario.uid })
      .then(setLeads)
      .finally(() => setCarregando(false))
  }, [usuario])

  useEffect(() => { carregar() }, [carregar])

  function fecharERecarregar() {
    setModalAcao(null)
    setModalReagendar(null)
    setModalReatribuir(null)
    setModalAvancar(null)
    carregar()
  }

  // ─── Drag-and-drop (desktop) ────────────────────────────────────────────────

  function onDragStart(e, lead) {
    dragLeadRef.current = lead
    e.dataTransfer.effectAllowed = 'move'
  }

  function onDragOver(e, coluna) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragSobre(coluna)
  }

  function onDragLeave() {
    setDragSobre(null)
  }

  function onDrop(e, coluna) {
    e.preventDefault()
    setDragSobre(null)
    const lead = dragLeadRef.current
    dragLeadRef.current = null
    if (!lead || lead.etapa === coluna) return
    tentarAvancar(lead, coluna)
  }

  function tentarAvancar(lead, paraEtapa) {
    const ordemAtual = COLUNAS.indexOf(lead.etapa)
    const ordemAlvo  = COLUNAS.indexOf(paraEtapa)
    if (ordemAlvo !== ordemAtual + 1) return  // só avança, nunca volta
    setModalAvancar({ lead, paraEtapa })
  }

  const leadsDeEtapa = (etapa) => leads.filter((l) => l.etapa === etapa)

  return (
    <div style={s.page}>
      <header style={s.header}>
        <strong style={{ fontSize: '17px' }}>Kanban</strong>
        <button onClick={carregar} style={s.btnAtualizar} title="Atualizar">↻</button>
      </header>

      {carregando && <p style={s.info}>Carregando…</p>}

      <div style={s.colunas}>
        {COLUNAS.map((etapa) => {
          const cor    = COLUNAS_COR[etapa]
          const lista  = leadsDeEtapa(etapa)
          const isDrop = dragSobre === etapa

          return (
            <div
              key={etapa}
              style={{ ...s.coluna, ...(isDrop ? s.colunaDestaque : {}) }}
              onDragOver={(e) => onDragOver(e, etapa)}
              onDragLeave={onDragLeave}
              onDrop={(e) => onDrop(e, etapa)}
            >
              <div style={{ ...s.colunaTitulo, borderColor: cor, color: cor }}>
                {ETAPAS_LABELS[etapa]}
                <span style={s.colunaContador}>{lista.length}</span>
              </div>

              {lista.map((lead) => (
                <div key={lead.id}>
                  <CardLead
                    lead={lead}
                    corBorda={cor}
                    draggable
                    onDragStart={onDragStart}
                    onRegistrarAcao={(l, tipo) => setModalAcao({ lead: l, tipoInicial: tipo })}
                    onReagendar={(l) => setModalReagendar(l)}
                    onReatribuir={(l) => setModalReatribuir(l)}
                  />
                  {/* Botão de avanço para mobile */}
                  {COLUNAS.indexOf(lead.etapa) < COLUNAS.length - 1 && (
                    <button
                      style={s.btnAvancar}
                      onClick={() => tentarAvancar(lead, COLUNAS[COLUNAS.indexOf(lead.etapa) + 1])}
                    >
                      Avançar → {ETAPAS_LABELS[COLUNAS[COLUNAS.indexOf(lead.etapa) + 1]]}
                    </button>
                  )}
                </div>
              ))}

              {!lista.length && (
                <p style={s.vazia}>Nenhum lead</p>
              )}
            </div>
          )
        })}
      </div>

      {/* Modal de avanço de etapa — reutiliza formulários da Etapa 1 */}
      {modalAvancar && (
        <Modal
          titulo={`Mover para ${ETAPAS_LABELS[modalAvancar.paraEtapa]}`}
          onFechar={() => setModalAvancar(null)}
        >
          {modalAvancar.paraEtapa === ETAPAS.QUALIFICACAO && (
            <FormQualificacao
              leadId={modalAvancar.lead.id}
              onSucesso={fecharERecarregar}
              onErro={(m) => alert(m)}
            />
          )}
          {modalAvancar.paraEtapa === ETAPAS.NEGOCIACAO && (
            <FormNegociacao
              leadId={modalAvancar.lead.id}
              onSucesso={fecharERecarregar}
              onErro={(m) => alert(m)}
            />
          )}
        </Modal>
      )}

      {modalAcao && (
        <ModalAcao
          lead={modalAcao.lead}
          tipoInicial={modalAcao.tipoInicial}
          onFechar={() => setModalAcao(null)}
          onSalvo={fecharERecarregar}
        />
      )}

      {modalReagendar && (
        <ModalReagendar
          lead={modalReagendar}
          onFechar={() => setModalReagendar(null)}
          onSalvo={fecharERecarregar}
        />
      )}

      {modalReatribuir && (
        <ModalReatribuir
          lead={modalReatribuir}
          onFechar={() => setModalReatribuir(null)}
          onSalvo={fecharERecarregar}
        />
      )}
    </div>
  )
}

const s = {
  page:           { minHeight: '100vh', background: '#f3f4f6', fontFamily: 'system-ui, sans-serif' },
  header:         {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '14px 16px', background: '#1a73e8', color: '#fff',
    position: 'sticky', top: 0, zIndex: 10,
  },
  btnAtualizar:   { background: 'rgba(255,255,255,.2)', border: 'none', color: '#fff',
                    fontSize: '20px', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' },
  colunas:        { display: 'flex', overflowX: 'auto', gap: 10, padding: '12px 12px 80px', alignItems: 'flex-start' },
  coluna:         { minWidth: 280, flex: '0 0 280px', background: '#f9fafb',
                    borderRadius: 12, padding: '10px 10px 12px', border: '2px solid transparent',
                    transition: 'border-color .15s' },
  colunaDestaque: { borderColor: '#1a73e8', background: '#eff6ff' },
  colunaTitulo:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    fontWeight: 700, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.5px',
                    padding: '0 2px 10px', borderBottom: '2px solid', marginBottom: 8 },
  colunaContador: { background: '#e5e7eb', color: '#374151', borderRadius: 99,
                    padding: '1px 8px', fontSize: '12px', fontWeight: 600 },
  vazia:          { color: '#9ca3af', fontSize: '13px', textAlign: 'center', padding: '20px 0' },
  info:           { textAlign: 'center', color: '#9ca3af', padding: '40px 0' },
  btnAvancar:     {
    width: '100%', marginBottom: 10, padding: '7px',
    background: '#f0fdf4', color: '#059669', border: '1px dashed #6ee7b7',
    borderRadius: 8, cursor: 'pointer', fontSize: '12px', fontWeight: 600,
  },
}
