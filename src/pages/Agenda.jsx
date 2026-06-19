import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { listarLeads } from '../services/leads'
import { notificarVencidosLocal, registrarPushNotificacoes } from '../services/notificacoes'
import { agruparPorAgenda } from '../utils/agenda'
import CardLead from '../components/CardLead'
import ModalAcao from '../components/ModalAcao'
import ModalReagendar from '../components/ModalReagendar'
import ModalReatribuir from '../components/ModalReatribuir'

export default function Agenda() {
  const { usuario } = useAuth()
  const [leads,        setLeads]        = useState([])
  const [carregando,   setCarregando]   = useState(true)
  const [modalAcao,    setModalAcao]    = useState(null)  // { lead, tipoInicial }
  const [modalReagendar, setModalReagendar] = useState(null)
  const [modalReatribuir, setModalReatribuir] = useState(null)

  const carregar = useCallback(() => {
    setCarregando(true)
    listarLeads({ role: usuario.role, uid: usuario.uid })
      .then((lista) => {
        setLeads(lista)
        notificarVencidosLocal(lista)
      })
      .finally(() => setCarregando(false))
  }, [usuario])

  useEffect(() => {
    carregar()
    // Registra push silenciosamente (só funciona se VITE_FIREBASE_VAPID_KEY estiver configurada)
    registrarPushNotificacoes(usuario.uid)
  }, [carregar, usuario.uid])

  function fecharERecarregar() {
    setModalAcao(null)
    setModalReagendar(null)
    setModalReatribuir(null)
    carregar()
  }

  const { vencidos, hoje, semana } = agruparPorAgenda(leads)
  const total = vencidos.length + hoje.length + semana.length

  return (
    <div style={s.page}>
      <header style={s.header}>
        <div>
          <strong style={{ fontSize: '17px' }}>Agenda de Hoje</strong>
          {!carregando && (
            <span style={s.contador}>{total} lead(s)</span>
          )}
        </div>
        <button onClick={carregar} style={s.btnAtualizar} title="Atualizar">↻</button>
      </header>

      <main style={s.main}>
        {carregando && <p style={s.info}>Carregando…</p>}

        {!carregando && total === 0 && (
          <div style={s.vazio}>
            <span style={{ fontSize: '40px' }}>🎉</span>
            <p>Nenhuma ação pendente esta semana!</p>
          </div>
        )}

        <Secao
          titulo="Vencidas"
          cor="#dc2626"
          leads={vencidos}
          onRegistrarAcao={(lead, tipo) => setModalAcao({ lead, tipoInicial: tipo })}
          onReagendar={(lead) => setModalReagendar(lead)}
          onReatribuir={(lead) => setModalReatribuir(lead)}
        />

        <Secao
          titulo="Hoje"
          cor="#1a73e8"
          leads={hoje}
          onRegistrarAcao={(lead, tipo) => setModalAcao({ lead, tipoInicial: tipo })}
          onReagendar={(lead) => setModalReagendar(lead)}
          onReatribuir={(lead) => setModalReatribuir(lead)}
        />

        <Secao
          titulo="Esta semana"
          cor="#059669"
          leads={semana}
          onRegistrarAcao={(lead, tipo) => setModalAcao({ lead, tipoInicial: tipo })}
          onReagendar={(lead) => setModalReagendar(lead)}
          onReatribuir={(lead) => setModalReatribuir(lead)}
        />
      </main>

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

function Secao({ titulo, cor, leads, onRegistrarAcao, onReagendar, onReatribuir }) {
  if (!leads.length) return null

  return (
    <section style={s.secao}>
      <div style={{ ...s.secaoTitulo, color: cor }}>
        <span style={{ ...s.secaoBolinha, background: cor }} />
        {titulo} <span style={s.secaoContador}>({leads.length})</span>
      </div>
      {leads.map((lead) => (
        <CardLead
          key={lead.id}
          lead={lead}
          corBorda={cor}
          onRegistrarAcao={onRegistrarAcao}
          onReagendar={onReagendar}
          onReatribuir={onReatribuir}
        />
      ))}
    </section>
  )
}

const s = {
  page:         { minHeight: '100vh', background: '#f3f4f6', fontFamily: 'system-ui, sans-serif' },
  header:       {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '14px 16px', background: '#1a73e8', color: '#fff',
    position: 'sticky', top: 0, zIndex: 10,
  },
  contador:     { fontSize: '12px', opacity: .8, marginLeft: 8 },
  btnAtualizar: { background: 'rgba(255,255,255,.2)', border: 'none', color: '#fff',
                  fontSize: '20px', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' },
  main:         { padding: '12px 12px 80px' },
  secao:        { marginBottom: 16 },
  secaoTitulo:  { display: 'flex', alignItems: 'center', gap: 6,
                  fontWeight: 700, fontSize: '13px', textTransform: 'uppercase',
                  letterSpacing: '.5px', marginBottom: 8 },
  secaoBolinha: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  secaoContador:{ fontWeight: 400, opacity: .7 },
  info:         { textAlign: 'center', color: '#9ca3af', padding: '40px 0' },
  vazio:        { display: 'flex', flexDirection: 'column', alignItems: 'center',
                  gap: 8, padding: '60px 0', color: '#6b7280', textAlign: 'center' },
}
