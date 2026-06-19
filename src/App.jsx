import { useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Agenda from './pages/Agenda'
import Kanban from './pages/Kanban'

function Autenticado() {
  const { usuario, logout } = useAuth()
  const [aba, setAba] = useState('agenda')

  return (
    <div style={{ paddingBottom: 64 }}>
      {/* Cabeçalho de usuário (só no Kanban e Agenda já tem o próprio header) */}
      <div style={s.userBar}>
        <span style={{ fontSize: '12px', color: '#9ca3af' }}>
          {usuario.nome} · {usuario.role}
        </span>
        <button onClick={logout} style={s.logoutBtn}>Sair</button>
      </div>

      {aba === 'agenda' && <Agenda />}
      {aba === 'kanban' && <Kanban />}

      {/* Barra de abas inferior — mobile-first */}
      <nav style={s.barra}>
        <button
          style={{ ...s.aba, ...(aba === 'agenda' ? s.abaAtiva : {}) }}
          onClick={() => setAba('agenda')}
        >
          <span style={s.abaIcon}>📅</span>
          <span style={s.abaLabel}>Agenda</span>
        </button>
        <button
          style={{ ...s.aba, ...(aba === 'kanban' ? s.abaAtiva : {}) }}
          onClick={() => setAba('kanban')}
        >
          <span style={s.abaIcon}>📋</span>
          <span style={s.abaLabel}>Kanban</span>
        </button>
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
  userBar: {
    display: 'none',  // oculto — cada página tem seu próprio header
  },
  barra: {
    position: 'fixed', bottom: 0, left: 0, right: 0,
    display: 'flex', background: '#fff',
    borderTop: '1px solid #e5e7eb',
    zIndex: 100,
  },
  aba: {
    flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
    gap: 2, padding: '8px 4px', background: 'none', border: 'none',
    cursor: 'pointer', color: '#9ca3af', fontFamily: 'system-ui, sans-serif',
  },
  abaAtiva: { color: '#1a73e8' },
  abaIcon:  { fontSize: '22px' },
  abaLabel: { fontSize: '11px', fontWeight: 600 },
}
