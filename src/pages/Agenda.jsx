import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { listarLeads } from '../services/leads'
import { notificarVencidosLocal, registrarPushNotificacoes } from '../services/notificacoes'
import { agruparPorAgenda } from '../utils/agenda'
import CardLead from '../components/CardLead'
import ModalAcao from '../components/ModalAcao'
import ModalReagendar from '../components/ModalReagendar'
import ModalReatribuir from '../components/ModalReatribuir'
import ModalGanho from '../components/ModalGanho'
import { ModalMarcarPerdido, ModalReabrirPerdido } from '../components/ModalPerdido'
import ModalHistorico from '../components/ModalHistorico'
import Filtros, { useFiltros } from '../components/Filtros'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useIsAdmin } from '../contexts/AuthContext'

export default function Agenda() {
  const { usuario } = useAuth()
  const isAdmin = useIsAdmin()
  const [todos,          setTodos]          = useState([])
  const [carregando,     setCarregando]     = useState(true)
  const [vendedores,     setVendedores]     = useState([])
  const [modalAcao,      setModalAcao]      = useState(null)
  const [modalReagendar, setModalReagendar] = useState(null)
  const [modalReatribuir,setModalReatribuir]= useState(null)
  const [modalGanho,     setModalGanho]     = useState(null)
  const [modalPerdido,   setModalPerdido]   = useState(null)
  const [modalReabrir,   setModalReabrir]   = useState(null)
  const [modalHistorico, setModalHistorico] = useState(null)

  const { filtros, setFiltros, ativos, aplicar, limpar } = useFiltros()

  const carregar = useCallback(() => {
    setCarregando(true)
    listarLeads({ role: usuario.role, uid: usuario.uid })
      .then((lista) => {
        setTodos(lista)
        const abertos = lista.filter((l) => !l.status || l.status === 'aberto')
        notificarVencidosLocal(abertos)
      })
      .finally(() => setCarregando(false))
  }, [usuario])

  useEffect(() => {
    carregar()
    registrarPushNotificacoes(usuario.uid)
    if (isAdmin) {
      getDocs(query(collection(db, 'users'), where('ativo', '==', true), where('role', '==', 'vendedor')))
        .then((snap) => setVendedores(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))))
    }
  }, [carregar, usuario.uid, isAdmin])

  function fechar() {
    setModalAcao(null); setModalReagendar(null); setModalReatribuir(null)
    setModalGanho(null); setModalPerdido(null); setModalReabrir(null); setModalHistorico(null)
    carregar()
  }

  // Leads da agenda: somente abertos, filtrados
  const abertos   = todos.filter((l) => !l.status || l.status === 'aberto')
  const filtrados  = aplicar(abertos, {})
  const { vencidos, hoje, semana } = agruparPorAgenda(filtrados)
  const total = vencidos.length + hoje.length + semana.length

  return (
    <div style={s.page}>
      <header style={s.header}>
        <div>
          <strong style={{ fontSize: '17px' }}>Agenda de Hoje</strong>
          {!carregando && <span style={s.contador}>{total} lead(s)</span>}
        </div>
        <button onClick={carregar} style={s.btnAtualizar} title="Atualizar">↻</button>
      </header>

      <Filtros filtros={filtros} setFiltros={setFiltros} ativos={ativos}
        onLimpar={limpar} vendedores={vendedores} />

      <main style={s.main}>
        {carregando && <p style={s.info}>Carregando…</p>}

        {!carregando && total === 0 && (
          <div style={s.vazio}>
            <span style={{ fontSize: '40px' }}>🎉</span>
            <p>{ativos > 0 ? 'Nenhum lead com esses filtros.' : 'Nenhuma ação pendente esta semana!'}</p>
          </div>
        )}

        {[
          { titulo: 'Vencidas', cor: '#dc2626', leads: vencidos },
          { titulo: 'Hoje',     cor: '#1a73e8', leads: hoje },
          { titulo: 'Esta semana', cor: '#059669', leads: semana },
        ].map(({ titulo, cor, leads }) =>
          leads.length ? (
            <section key={titulo} style={s.secao}>
              <div style={{ ...s.secaoTitulo, color: cor }}>
                <span style={{ ...s.bolinha, background: cor }} />
                {titulo} <span style={s.secaoContador}>({leads.length})</span>
              </div>
              {leads.map((lead) => (
                <CardLead
                  key={lead.id} lead={lead} corBorda={cor}
                  onRegistrarAcao={(l, tipo) => setModalAcao({ lead: l, tipoInicial: tipo })}
                  onReagendar={(l) => setModalReagendar(l)}
                  onReatribuir={(l) => setModalReatribuir(l)}
                  onGanho={(l) => setModalGanho(l)}
                  onPerdido={(l) => setModalPerdido(l)}
                  onReabrir={(l) => setModalReabrir(l)}
                  onHistorico={(l) => setModalHistorico(l)}
                />
              ))}
            </section>
          ) : null
        )}
      </main>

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
  contador:     { fontSize: '12px', opacity: .8, marginLeft: 8 },
  btnAtualizar: { background: 'rgba(255,255,255,.2)', border: 'none', color: '#fff',
                  fontSize: '20px', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' },
  main:         { padding: '12px 12px 80px' },
  secao:        { marginBottom: 16 },
  secaoTitulo:  { display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px',
                  textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 8 },
  bolinha:      { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  secaoContador:{ fontWeight: 400, opacity: .7 },
  info:         { textAlign: 'center', color: '#9ca3af', padding: '40px 0' },
  vazio:        { display: 'flex', flexDirection: 'column', alignItems: 'center',
                  gap: 8, padding: '60px 0', color: '#6b7280', textAlign: 'center' },
}
