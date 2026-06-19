import { calcularAlertas, ALERTAS_CONFIG } from '../utils/alertas'

export default function BadgesAlerta({ lead, max = 3 }) {
  const alertas = calcularAlertas(lead)
  if (!alertas.length) return null

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 4 }}>
      {alertas.slice(0, max).map((a) => {
        const cfg = ALERTAS_CONFIG[a]
        return (
          <span key={a} style={{ ...s.badge, background: cfg.cor }}>
            {cfg.label}
          </span>
        )
      })}
      {alertas.length > max && (
        <span style={{ ...s.badge, background: '#6b7280' }}>
          +{alertas.length - max}
        </span>
      )}
    </div>
  )
}

const s = {
  badge: {
    color: '#fff', fontSize: '11px', fontWeight: 700,
    padding: '2px 7px', borderRadius: 99, whiteSpace: 'nowrap',
  },
}
