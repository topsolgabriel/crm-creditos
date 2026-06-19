import { useState } from 'react'
import WhatsAppButton from './WhatsAppButton'
import BadgesAlerta from './BadgesAlerta'
import Modal from './Modal'
import { CLASSIFICACOES_LABELS, ETAPAS_LABELS, STATUS_LEAD } from '../constants'
import { formatarDataRelativa } from '../utils/agenda'
import { calcularAlertas, ALERTAS } from '../utils/alertas'
import { useIsAdmin } from '../contexts/AuthContext'

/**
 * Card reutilizável — Agenda e Kanban.
 *
 * Callbacks esperados (todos opcionais se o pai não precisar):
 *   onRegistrarAcao(lead, tipoInicial)
 *   onReagendar(lead)
 *   onReatribuir(lead)   — admin
 *   onGanho(lead)
 *   onPerdido(lead)
 *   onReabrir(lead)      — perdido
 *   onHistorico(lead)
 */
export default function CardLead({
  lead,
  onRegistrarAcao,
  onReagendar,
  onReatribuir,
  onGanho,
  onPerdido,
  onReabrir,
  onHistorico,
  corBorda = '#1a73e8',
  draggable = false,
  onDragStart,
}) {
  const isAdmin = useIsAdmin()
  const alertas = calcularAlertas(lead)
  const parado7 = alertas.includes(ALERTAS.PARADO_7DIAS)
  const [menuAberto, setMenuAberto] = useState(false)

  const status     = lead.status ?? STATUS_LEAD.ABERTO
  const isAberto   = status === STATUS_LEAD.ABERTO
  const isPerdido  = status === STATUS_LEAD.PERDIDO
  const isGanho    = status === STATUS_LEAD.GANHO

  function acao(fn, ...args) {
    setMenuAberto(false)
    fn?.(...args)
  }

  return (
    <div
      style={{ ...s.card, borderLeft: `4px solid ${corBorda}`,
        opacity: isGanho || isPerdido ? .85 : 1 }}
      draggable={draggable}
      onDragStart={draggable ? (e) => onDragStart?.(e, lead) : undefined}
    >
      <BadgesAlerta lead={lead} />

      {/* Status badge para ganho/perdido */}
      {(isGanho || isPerdido) && (
        <span style={{ ...s.statusBadge, background: isGanho ? '#059669' : '#dc2626' }}>
          {isGanho ? '✅ Ganho' : '❌ Perdido'}
          {isPerdido && lead.motivoPerda && ` · ${lead.motivoPerda}`}
        </span>
      )}

      <div style={s.info}>
        <span style={s.nome}>{lead.nome}</span>
        <span style={s.sub}>
          {lead.cidade}
          {lead.classificacao && ` · ${CLASSIFICACOES_LABELS[lead.classificacao] ?? lead.classificacao}`}
          {' · '}{ETAPAS_LABELS[lead.etapa] ?? lead.etapa}
        </span>
        {isAberto && lead.proximaAcao && (
          <span style={s.proxima}>
            → {lead.proximaAcao}
            {lead.dataProximaAcao && (
              <span style={s.data}> ({formatarDataRelativa(lead.dataProximaAcao)})</span>
            )}
          </span>
        )}
        {isGanho && lead.dataFechamento && (
          <span style={s.proxima}>Fechado em {formatarDataRelativa(lead.dataFechamento)}</span>
        )}
      </div>

      {/* Ações principais — só para leads abertos */}
      {isAberto && (
        <div style={s.acoes}>
          <button style={s.btnLigou} onClick={() => onRegistrarAcao?.(lead, 'ligacao')}>
            📞 Liguei
          </button>
          <WhatsAppButton telefone={lead.telefone} nomeCliente={lead.nome} />
          <button style={s.btnAcao} onClick={() => onReagendar?.(lead)}>
            📅 Reagendar
          </button>
          {isAdmin && parado7 && (
            <button style={s.btnReatribuir} onClick={() => onReatribuir?.(lead)}>
              🔁 Reatribuir
            </button>
          )}
        </div>
      )}

      {/* Rodapé — menu "⋯" com ações adicionais */}
      <div style={s.rodape}>
        <div style={{ position: 'relative' }}>
          <button style={s.btnMais} onClick={() => setMenuAberto((v) => !v)}>
            ⋯ Mais
          </button>
          {menuAberto && (
            <div style={s.menu}>
              {isAberto && (
                <button style={s.menuItem} onClick={() => acao(onGanho, lead)}>
                  ✅ Marcar Ganho
                </button>
              )}
              {isAberto && (
                <button style={s.menuItem} onClick={() => acao(onPerdido, lead)}>
                  ❌ Marcar Perdido
                </button>
              )}
              {isPerdido && (
                <button style={s.menuItem} onClick={() => acao(onReabrir, lead)}>
                  🔄 Reabrir Lead
                </button>
              )}
              <button style={s.menuItem} onClick={() => acao(onHistorico, lead)}>
                📖 Histórico
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Clique fora fecha o menu */}
      {menuAberto && (
        <div style={s.overlay} onClick={() => setMenuAberto(false)} />
      )}
    </div>
  )
}

const s = {
  card: {
    background: '#fff', borderRadius: 12, padding: '12px 14px', marginBottom: 10,
    boxShadow: '0 1px 4px rgba(0,0,0,.08)', display: 'flex', flexDirection: 'column', gap: 8,
    position: 'relative',
  },
  statusBadge: { color: '#fff', fontSize: '12px', fontWeight: 700,
    padding: '2px 8px', borderRadius: 99, alignSelf: 'flex-start' },
  info:     { display: 'flex', flexDirection: 'column', gap: 3 },
  nome:     { fontWeight: 700, fontSize: '15px' },
  sub:      { fontSize: '12px', color: '#6b7280' },
  proxima:  { fontSize: '13px', color: '#374151' },
  data:     { color: '#9ca3af' },
  acoes:    { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  rodape:   { display: 'flex', justifyContent: 'flex-end' },
  btnLigou: { padding: '7px 13px', background: '#1a73e8', color: '#fff',
    border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: '13px', fontWeight: 600 },
  btnAcao:  { padding: '7px 13px', background: '#f3f4f6', color: '#374151',
    border: '1px solid #e5e7eb', borderRadius: 8, cursor: 'pointer', fontSize: '13px' },
  btnReatribuir: { padding: '7px 13px', background: '#faf5ff', color: '#7c3aed',
    border: '1px solid #c4b5fd', borderRadius: 8, cursor: 'pointer', fontSize: '13px' },
  btnMais:  { padding: '5px 12px', background: '#f3f4f6', color: '#6b7280',
    border: '1px solid #e5e7eb', borderRadius: 8, cursor: 'pointer', fontSize: '12px' },
  menu: {
    position: 'absolute', bottom: '110%', right: 0, background: '#fff',
    border: '1px solid #e5e7eb', borderRadius: 10, boxShadow: '0 4px 16px rgba(0,0,0,.12)',
    zIndex: 200, minWidth: 180, overflow: 'hidden',
  },
  menuItem: { display: 'block', width: '100%', padding: '11px 14px', background: 'none',
    border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '13px', fontWeight: 500,
    fontFamily: 'system-ui, sans-serif', color: '#111827' },
  overlay:  { position: 'fixed', inset: 0, zIndex: 199 },
}
