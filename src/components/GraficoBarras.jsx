/**
 * Gráfico de barras horizontais, CSS puro, sem biblioteca.
 * @prop {Array<{ label, valor, cor? }>} dados
 * @prop {string} [cor]  cor padrão de todas as barras
 * @prop {string} [titulo]
 */
export default function GraficoBarras({ dados = [], cor = '#1a73e8', titulo }) {
  if (!dados.length) return <p style={s.vazio}>Sem dados</p>
  const max = Math.max(...dados.map((d) => d.valor), 1)

  return (
    <div style={s.wrap}>
      {titulo && <p style={s.titulo}>{titulo}</p>}
      {dados.map(({ label, valor, cor: c }) => {
        const pct = (valor / max) * 100
        return (
          <div key={label} style={s.linha}>
            <span style={s.label}>{label}</span>
            <div style={s.barra}>
              <div style={{ ...s.fill, width: `${pct}%`, background: c ?? cor }} />
              <span style={s.valor}>{valor}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const s = {
  wrap:  { display: 'flex', flexDirection: 'column', gap: 6 },
  titulo:{ fontWeight: 700, fontSize: '13px', margin: '0 0 4px', color: '#374151' },
  linha: { display: 'flex', alignItems: 'center', gap: 8 },
  label: { width: 110, fontSize: '12px', textAlign: 'right', color: '#6b7280',
           flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  barra: { flex: 1, background: '#f3f4f6', borderRadius: 6, height: 26, position: 'relative', overflow: 'hidden' },
  fill:  { height: '100%', borderRadius: 6, transition: 'width .4s ease' },
  valor: { position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
           fontSize: '11px', fontWeight: 700, color: '#374151' },
  vazio: { color: '#9ca3af', fontSize: '13px', textAlign: 'center', padding: '12px 0', margin: 0 },
}
