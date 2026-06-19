import { useState } from 'react'
import { calcularAlertas, ALERTAS } from '../utils/alertas'
import { ETAPAS_LABELS, CLASSIFICACOES_LABELS, ORIGENS_LABELS, STATUS_LEAD } from '../constants'
import { useIsAdmin } from '../contexts/AuthContext'

const FILTROS_VAZIO = {
  texto:              '',    // busca por nome/cidade
  vendedorId:         '',
  etapa:              '',
  classificacao:      '',
  status:             '',
  origem:             '',
  semProximaAcao:     false,
  vencidos:           false,
  parado7:            false,
  semContato3:        false,
  dataCriacaoInicio:  '',
  dataCriacaoFim:     '',
  dataFechamentoInicio:'',
  dataFechamentoFim:  '',
}

export function useFiltros() {
  const [filtros, setFiltros] = useState(FILTROS_VAZIO)
  const ativos = Object.values(filtros).filter(Boolean).length

  function aplicar(leads, vendedoresMap = {}) {
    return leads.filter((l) => {
      const alertas = calcularAlertas(l)

      if (filtros.texto) {
        const t = filtros.texto.toLowerCase()
        if (!l.nome?.toLowerCase().includes(t) && !l.cidade?.toLowerCase().includes(t)) return false
      }
      if (filtros.vendedorId && l.vendedorId !== filtros.vendedorId) return false
      if (filtros.etapa       && l.etapa          !== filtros.etapa)        return false
      if (filtros.classificacao && l.classificacao !== filtros.classificacao) return false
      if (filtros.status      && (l.status ?? 'aberto') !== filtros.status) return false
      if (filtros.origem      && l.origem          !== filtros.origem)       return false
      if (filtros.semProximaAcao && !alertas.includes(ALERTAS.SEM_PROXIMA_ACAO)) return false
      if (filtros.vencidos       && !alertas.includes(ALERTAS.VENCIDO))          return false
      if (filtros.parado7        && !alertas.includes(ALERTAS.PARADO_7DIAS))     return false
      if (filtros.semContato3    && !alertas.includes(ALERTAS.SEM_CONTATO_3DIAS))return false

      const criacao = l.dataCriacao?.toDate?.()?.toISOString?.()?.slice(0, 10) ?? ''
      if (filtros.dataCriacaoInicio && criacao < filtros.dataCriacaoInicio) return false
      if (filtros.dataCriacaoFim   && criacao > filtros.dataCriacaoFim)     return false

      if (filtros.dataFechamentoInicio && (l.dataFechamento ?? '') < filtros.dataFechamentoInicio) return false
      if (filtros.dataFechamentoFim    && (l.dataFechamento ?? '') > filtros.dataFechamentoFim)    return false

      return true
    })
  }

  return { filtros, setFiltros, ativos, aplicar, limpar: () => setFiltros(FILTROS_VAZIO) }
}

export default function Filtros({ filtros, setFiltros, ativos, onLimpar, vendedores = [] }) {
  const [aberto, setAberto] = useState(false)
  const isAdmin = useIsAdmin()

  function set(campo) {
    return (e) => setFiltros((f) => ({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  }

  return (
    <div style={s.wrap}>
      <button onClick={() => setAberto((v) => !v)} style={s.btnToggle}>
        🔍 Filtros {ativos > 0 && <span style={s.badge}>{ativos}</span>}
        <span style={{ fontSize: '11px', opacity: .7 }}>{aberto ? '▲' : '▼'}</span>
      </button>

      {aberto && (
        <div style={s.painel}>
          <div style={s.linha}>
            <input style={s.input} placeholder="Buscar nome ou cidade…"
              value={filtros.texto} onChange={set('texto')} />
          </div>

          <div style={s.grade}>
            {isAdmin && vendedores.length > 0 && (
              <select style={s.select} value={filtros.vendedorId} onChange={set('vendedorId')}>
                <option value="">Todos os vendedores</option>
                {vendedores.map((v) => <option key={v.uid} value={v.uid}>{v.nome}</option>)}
              </select>
            )}

            <select style={s.select} value={filtros.etapa} onChange={set('etapa')}>
              <option value="">Todas as etapas</option>
              {Object.entries(ETAPAS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>

            <select style={s.select} value={filtros.classificacao} onChange={set('classificacao')}>
              <option value="">Todas as temperaturas</option>
              {Object.entries(CLASSIFICACOES_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>

            <select style={s.select} value={filtros.status} onChange={set('status')}>
              <option value="">Todos os status</option>
              <option value="aberto">Aberto</option>
              <option value="ganho">Ganho</option>
              <option value="perdido">Perdido</option>
            </select>

            <select style={s.select} value={filtros.origem} onChange={set('origem')}>
              <option value="">Todas as origens</option>
              {Object.entries(ORIGENS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>

          <div style={s.checkboxes}>
            {[
              ['semProximaAcao', 'Sem próxima ação'],
              ['vencidos',       'Ação vencida'],
              ['parado7',        'Parado +7d'],
              ['semContato3',    'Sem contato +3d'],
            ].map(([campo, label]) => (
              <label key={campo} style={s.check}>
                <input type="checkbox" checked={filtros[campo]} onChange={set(campo)} />
                {label}
              </label>
            ))}
          </div>

          <div style={s.grade}>
            <div>
              <p style={s.miniLabel}>Criação — de</p>
              <input style={s.input} type="date" value={filtros.dataCriacaoInicio} onChange={set('dataCriacaoInicio')} />
            </div>
            <div>
              <p style={s.miniLabel}>Criação — até</p>
              <input style={s.input} type="date" value={filtros.dataCriacaoFim} onChange={set('dataCriacaoFim')} />
            </div>
            <div>
              <p style={s.miniLabel}>Fechamento — de</p>
              <input style={s.input} type="date" value={filtros.dataFechamentoInicio} onChange={set('dataFechamentoInicio')} />
            </div>
            <div>
              <p style={s.miniLabel}>Fechamento — até</p>
              <input style={s.input} type="date" value={filtros.dataFechamentoFim} onChange={set('dataFechamentoFim')} />
            </div>
          </div>

          {ativos > 0 && (
            <button onClick={onLimpar} style={s.btnLimpar}>Limpar filtros ({ativos})</button>
          )}
        </div>
      )}
    </div>
  )
}

const s = {
  wrap:       { background: '#fff', borderBottom: '1px solid #e5e7eb' },
  btnToggle:  { width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px',
                background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px',
                fontWeight: 600, color: '#374151', fontFamily: 'system-ui, sans-serif' },
  badge:      { background: '#1a73e8', color: '#fff', borderRadius: 99, padding: '1px 7px', fontSize: '11px' },
  painel:     { padding: '8px 12px 14px', display: 'flex', flexDirection: 'column', gap: 10 },
  linha:      {},
  grade:      { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 6 },
  input:      { width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 7,
                fontSize: '13px', boxSizing: 'border-box' },
  select:     { width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 7, fontSize: '13px' },
  checkboxes: { display: 'flex', flexWrap: 'wrap', gap: 10 },
  check:      { display: 'flex', alignItems: 'center', gap: 5, fontSize: '13px', cursor: 'pointer' },
  miniLabel:  { fontSize: '11px', color: '#9ca3af', margin: '0 0 3px' },
  btnLimpar:  { alignSelf: 'flex-start', padding: '6px 12px', background: '#fef2f2', color: '#dc2626',
                border: '1px solid #fca5a5', borderRadius: 6, cursor: 'pointer', fontSize: '13px' },
}
