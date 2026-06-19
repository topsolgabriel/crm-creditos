import { useEffect, useState, useCallback, useRef } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth, useIsAdmin } from '../contexts/AuthContext'
import { listarLeads } from '../services/leads'
import Modal from '../components/Modal'
import CardLead from '../components/CardLead'
import ModalAcao from '../components/ModalAcao'
import ModalReagendar from '../components/ModalReagendar'
import ModalReatribuir from '../components/ModalReatribuir'
import ModalGanho from '../components/ModalGanho'
import { ModalMarcarPerdido, ModalReabrirPerdido } from '../components/ModalPerdido'
import ModalHistorico from '../components/ModalHistorico'
import Filtros, { useFiltros } from '../components/Filtros'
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
  const isAdmin = useIsAdmin()
  const [todos,           setTodos]           = useState([])
  const [carregando,      setCarregando]       = useState(true)
  const [vendedores,      setVendedores]       = useState([])
  const [dragSobre,       setDragSobre]        = useState(null)
  const [modalAcao,       setModalAcao]        = useState(null)
  const [modalReagendar,  setModalReagendar]   = useState(null)
  const [modalReatribuir, setModalReatribuir]  = useState(null)
  const [modalGanho,      setModalGanho]       = useState(null)
  const [modalPerdido,    setModalPerdido]     = useState(null)
  const [modalReabrir,    setModalReabrir]     = useState(null)
  const [modalHistorico,  setModalHistorico]   = useState(null)
  const [modalAvancar,    setModalAvancar]     = useState(null)
  const dragLeadRef = useRef(null)

  const { filtros, setFiltros, ativos, aplicar, limpar } = useFiltros()

  const carregar = useCallback(() => {
    setCarregando(true)
    listarLeads({ role: usuario.role, uid: usuario.uid })
      .then(setTodos)
      .finally(() => setCarregando(false))
  }, [usuario])

  useEffect(() => {
    carregar()
    if (isAdmin) {
      getDocs(query(collection(db, 'users'), where('ativo', '==', true), where('role', '==', 'vendedor')))
        .then((snap) => setVendedores(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))))
    }
  }, [carregar, isAdmin])

  function fechar() {
    setModalAcao(null); setModalReagendar(null); setModalReatribuir(null)
    setModalGanho(null); setModalPerdido(null); setModalReabrir(null)
    setModalHistorico(null); setModalAvancar(null)
    carregar()
  }

  // Kanban: somente abertos, filtrados
  const abertos   = todos.filter((l) => !l.status || l.status === 'aberto')
  const filtrados  = aplicar(abertos, {})

  function onDragStart(e, lead) { dragLeadRef.current = lead; e.dataTransfer.effectAllowed = 'move' }
  function onDragOver(e, coluna) { e.preventDefault(); setDragSobre(coluna) }
  function onDragLeave() { setDragSobre(null) }
  function onDrop(e, coluna) {
    e.preventDefault(); setDragSobre(null)
    const lead = dragLeadRef.current; dragLeadRef.current = null
    if (!lead || lead.etapa === coluna) return
    tentarAvancar(lead, coluna)
  }

  function tentarAvancar(lead, paraEtapa) {
    if (COLUNAS.indexOf(paraEtapa) !== COLUNAS.indexOf(lead.etapa) + 1) return
    setModalAvancar({ lead, paraEtapa })
  }

  return (
    <div style={s.page}>
      <header style={s.header}>
        <strong style={{ fontSize: '17px' }}>Kanban</strong>
        <button onClick={carregar} style={s.btnAtualizar} title="Atualizar">↻</button>
      </header>

      <Filtros filtros={filtros} setFiltros={setFiltros} ativos={ativos}
        onLimpar={limpar} vendedores={vendedores} />

      {carregando && <p style={s.info}>Carregando…</p>}

      <div style={s.colunas}>
        {COLUNAS.map((etapa) => {
          const cor   = COLUNAS_COR[etapa]
          const lista = filtrados.filter((l) => l.etapa === etapa)
          return (
            <div key={etapa} style={{ ...s.coluna, ...(dragSobre === etapa ? s.destaque : {}) }}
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
                  <CardLead lead={lead} corBorda={cor} draggable onDragStart={onDragStart}
                    onRegistrarAcao={(l, tipo) => setModalAcao({ lead: l, tipoInicial: tipo })}
                    onReagendar={(l) => setModalReagendar(l)}
                    onReatribuir={(l) => setModalReatribuir(l)}
                    onGanho={(l) => setModalGanho(l)}
                    onPerdido={(l) => setModalPerdido(l)}
                    onReabrir={(l) => setModalReabrir(l)}
                    onHistorico={(l) => setModalHistorico(l)}
                  />
                  {COLUNAS.indexOf(lead.etapa) < COLUNAS.length - 1 && (
                    <button style={s.btnAvancar}
                      onClick={() => tentarAvancar(lead, COLUNAS[COLUNAS.indexOf(lead.etapa) + 1])}>
                      Avançar → {ETAPAS_LABELS[COLUNAS[COLUNAS.indexOf(lead.etapa) + 1]]}
                    </button>
                  )}
                </div>
              ))}
              {!lista.length && <p style={s.vazia}>Nenhum lead</p>}
            </div>
          )
        })}
      </div>

      {modalAvancar && (
        <Modal titulo={`Mover para ${ETAPAS_LABELS[modalAvancar.paraEtapa]}`} onFechar={() => setModalAvancar(null)}>
          {modalAvancar.paraEtapa === ETAPAS.QUALIFICACAO && (
            <FormQualificacao leadId={modalAvancar.lead.id} onSucesso={fechar} onErro={alert} />
          )}
          {modalAvancar.paraEtapa === ETAPAS.NEGOCIACAO && (
            <FormNegociacao leadId={modalAvancar.lead.id} onSucesso={fechar} onErro={alert} />
          )}
        </Modal>
      )}

      {modalAcao      && <ModalAcao lead={modalAcao.lead} tipoInicial={modalAcao.tipoInicial} onFechar={fechar} onSalvo={fechar} />}
      {modalReagendar && <ModalReagendar lead={modalReagendar} onFechar={fechar} onSalvo={fechar} />}
      {modalReatribuir&& <ModalReatribuir lead={modalReatribuir} onFechar={fechar} onSalvo={fechar} />}
      {modalGanho     && <ModalGanho lead={modalGanho} onFechar={fechar} onSalvo={fechar} />}
      {modalPerdido   && <ModalMarcarPerdido lead={modalPerdido} onFechar={fechar} onSalvo={fechar} />}
      {modalReabrir   && <ModalReabrirPerdido lead={modalReabrir} onFechar={fechar} onSalvo={fechar} />}
      {modalHistorico && <ModalHistorico lead={modalHistorico} onFechar={() => setModalHistorico(null)} />}
    </div>
  )
}

const s = {
  page:         { minHeight: '100vh', background: '#f3f4f6', fontFamily: 'system-ui, sans-serif' },
  header:       { display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '14px 16px', background: '#1a73e8', color: '#fff',
                  position: 'sticky', top: 0, zIndex: 20 },
  btnAtualizar: { background: 'rgba(255,255,255,.2)', border: 'none', color: '#fff',
                  fontSize: '20px', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' },
  colunas:      { display: 'flex', overflowX: 'auto', gap: 10, padding: '12px 12px 80px', alignItems: 'flex-start' },
  coluna:       { minWidth: 280, flex: '0 0 280px', background: '#f9fafb',
                  borderRadius: 12, padding: '10px 10px 12px', border: '2px solid transparent', transition: 'border-color .15s' },
  destaque:     { borderColor: '#1a73e8', background: '#eff6ff' },
  colunaTitulo: { display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontWeight: 700, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.5px',
                  padding: '0 2px 10px', borderBottom: '2px solid', marginBottom: 8 },
  colunaContador:{ background: '#e5e7eb', color: '#374151', borderRadius: 99, padding: '1px 8px', fontSize: '12px', fontWeight: 600 },
  vazia:        { color: '#9ca3af', fontSize: '13px', textAlign: 'center', padding: '20px 0' },
  info:         { textAlign: 'center', color: '#9ca3af', padding: '40px 0' },
  btnAvancar:   { width: '100%', marginBottom: 10, padding: '7px', background: '#f0fdf4', color: '#059669',
                  border: '1px dashed #6ee7b7', borderRadius: 8, cursor: 'pointer', fontSize: '12px', fontWeight: 600 },
}
