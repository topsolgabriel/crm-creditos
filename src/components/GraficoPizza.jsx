/**
 * Gráfico de pizza via conic-gradient CSS, sem biblioteca.
 * @prop {Array<{ label, valor, cor }>} dados
 * @prop {number} [tamanho]
 * @prop {string} [titulo]
 */
export default function GraficoPizza({ dados = [], tamanho = 140, titulo }) {
  const total = dados.reduce((s, d) => s + d.valor, 0)
  if (!total) return <p style={s.vazio}>Sem dados</p>

  let angulo = 0
  const partes = dados.map(({ valor, cor }) => {
    const deg = (valor / total) * 360
    const parte = `${cor} ${angulo}deg ${angulo + deg}deg`
    angulo += deg
    return parte
  })

  return (
    <div style={s.wrap}>
      {titulo && <p style={s.titulo}>{titulo}</p>}
      <div style={s.conteudo}>
        <div style={{ ...s.pizza, width: tamanho, height: tamanho,
          background: `conic-gradient(${partes.join(', ')})` }} />
        <div style={s.legenda}>
          {dados.map(({ label, valor, cor }) => (
            <div key={label} style={s.item}>
              <div style={{ ...s.quadrado, background: cor }} />
              <span style={s.itemLabel}>{label}:</span>
              <strong style={s.itemValor}>{valor}</strong>
              <span style={s.itemPct}>({Math.round((valor / total) * 100)}%)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const s = {
  wrap:      { display: 'flex', flexDirection: 'column', gap: 8 },
  titulo:    { fontWeight: 700, fontSize: '13px', margin: 0, color: '#374151' },
  conteudo:  { display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  pizza:     { borderRadius: '50%', flexShrink: 0 },
  legenda:   { display: 'flex', flexDirection: 'column', gap: 4 },
  item:      { display: 'flex', alignItems: 'center', gap: 5, fontSize: '12px' },
  quadrado:  { width: 11, height: 11, borderRadius: 2, flexShrink: 0 },
  itemLabel: { color: '#6b7280' },
  itemValor: { color: '#111827' },
  itemPct:   { color: '#9ca3af' },
  vazio:     { color: '#9ca3af', fontSize: '13px', textAlign: 'center', padding: '12px 0', margin: 0 },
}
