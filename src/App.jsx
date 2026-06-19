import { useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Agenda from './pages/Agenda'
import Kanban from './pages/Kanban'
import DashboardV2 from './pages/DashboardV2'

function Autenticado() {
  const { usuario, logout } = useAuth()
  const [aba, setAba] = useState('agenda')

  return (
    <div style={{ paddingBottom: 64 }}>
      {aba === 'agenda'     && <Agenda />}
      {aba === 'kanban'     && <Kanban />}
      {aba === 'dashboard'  && <DashboardV2 />}

      <nav style={s.barra}>
        {[
          { id: 'agenda',    icone: '📅', label: 'Agenda' },
          { id: 'kanban',    icone: '📋', label: 'Kanban' },
          { id: 'dashboard', icone: '📊', label: 'Dashboard' },
        ].map(({ id, icone, label }) => (
          <button key={id} style={{ ...s.aba, ...(aba === id ? s.abaAtiva : {}) }}
            onClick={() => setAba(id)}>
            <span style={s.abaIcon}>{icone}</span>
            <span style={s.abaLabel}>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

function Roteador() {
  const { usuario, carregando } = useAuth()

  if (carregando) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <p>Carregando…</p>
      </div>
    )
  }

  return usuario ? <Autenticado /> : <Login />
}

export default function App() {
  return (
    <AuthProvider>
      <Roteador />
    </AuthProvider>
  )
}

const s = {
  barra:    { position: 'fixed', bottom: 0, left: 0, right: 0, display: 'flex',
              background: '#fff', borderTop: '1px solid #e5e7eb', zIndex: 100 },
  aba:      { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 2, padding: '8px 4px', background: 'none', border: 'none',
              cursor: 'pointer', color: '#9ca3af', fontFamily: 'system-ui, sans-serif' },
  abaAtiva: { color: '#1a73e8' },
  abaIcon:  { fontSize: '22px' },
  abaLabel: { fontSize: '11px', fontWeight: 600 },
}
