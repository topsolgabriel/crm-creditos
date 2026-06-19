import { useEffect } from 'react'

export default function Modal({ titulo, onFechar, children }) {
  // Fecha com Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onFechar])

  return (
    <div style={s.overlay} onClick={(e) => e.target === e.currentTarget && onFechar()}>
      <div style={s.caixa}>
        <div style={s.cabecalho}>
          <strong style={{ fontSize: '16px' }}>{titulo}</strong>
          <button onClick={onFechar} style={s.btnFechar} aria-label="Fechar">✕</button>
        </div>
        <div style={s.corpo}>{children}</div>
      </div>
    </div>
  )
}

const s = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)',
    display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    zIndex: 1000,
  },
  caixa: {
    background: '#fff', borderRadius: '16px 16px 0 0',
    width: '100%', maxWidth: 480, maxHeight: '90vh',
    display: 'flex', flexDirection: 'column', overflow: 'hidden',
  },
  cabecalho: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '16px 20px', borderBottom: '1px solid #eee',
  },
  corpo: { padding: '20px', overflowY: 'auto', flex: 1 },
  btnFechar: {
    background: 'none', border: 'none', fontSize: '18px',
    cursor: 'pointer', color: '#888', padding: '4px 8px',
  },
}
