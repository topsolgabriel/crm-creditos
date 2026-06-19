import WhatsAppButton from './WhatsAppButton'
import BadgesAlerta from './BadgesAlerta'
import { CLASSIFICACOES_LABELS, ETAPAS_LABELS } from '../constants'
import { formatarDataRelativa } from '../utils/agenda'
import { calcularAlertas, ALERTAS } from '../utils/alertas'
import { useIsAdmin } from '../contexts/AuthContext'

/**
 * Card reutilizável — usado na Agenda e no Kanban.
 *
 * @prop {object}   lead
 * @prop {Function} onRegistrarAcao   (lead, tipoInicial) => void
 * @prop {Function} onReagendar       (lead) => void
 * @prop {Function} [onReatribuir]    (lead) => void  — apenas admin
 * @prop {string}   [corBorda]        — cor da borda esquerda (seção da agenda)
 * @prop {boolean}  [draggable]       — habilita arrastar (Kanban)
 * @prop {Function} [onDragStart]     — (e, lead) => void
 */
export default function CardLead({
  lead,
  onRegistrarAcao,
  onReagendar,
  onReatribuir,
  corBorda = '#1a73e8',
  draggable = false,
  onDragStart,
}) {
  const isAdmin = useIsAdmin()
  const alertas = calcularAlertas(lead)
  const parado7 = alertas.includes(ALERTAS.PARADO_7DIAS)

  return (
    <div
      style={{ ...s.card, borderLeft: `4px solid ${corBorda}` }}
      draggable={draggable}
      onDragStart={draggable ? (e) => onDragStart?.(e, lead) : undefined}
    >
      <BadgesAlerta lead={lead} />

      <div style={s.info}>
        <span style={s.nome}>{lead.nome}</span>
        <span style={s.sub}>
          {lead.cidade}
          {lead.classificacao && ` · ${CLASSIFICACOES_LABELS[lead.classificacao] ?? lead.classificacao}`}
          {' · '}{ETAPAS_LABELS[lead.etapa] ?? lead.etapa}
        </span>
        {lead.proximaAcao && (
          <span style={s.proxima}>
            → {lead.proximaAcao}
            {lead.dataProximaAcao && (
              <span style={s.data}> ({formatarDataRelativa(lead.dataProximaAcao)})</span>
            )}
          </span>
        )}
      </div>

      <div style={s.acoes}>
        <button style={s.btnLigou} onClick={() => onRegistrarAcao(lead, 'ligacao')}>
          📞 Liguei
        </button>

        <WhatsAppButton telefone={lead.telefone} nomeCliente={lead.nome} />

        <button style={s.btnAcao} onClick={() => onReagendar(lead)}>
          📅 Reagendar
        </button>

        {isAdmin && parado7 && (
          <button style={s.btnReatribuir} onClick={() => onReatribuir?.(lead)}>
            🔁 Reatribuir
          </button>
        )}
      </div>
    </div>
  )
}

const s = {
  card: {
    background: '#fff',
    borderRadius: 12,
    padding: '12px 14px',
    marginBottom: 10,
    boxShadow: '0 1px 4px rgba(0,0,0,.08)',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  info:     { display: 'flex', flexDirection: 'column', gap: 3 },
  nome:     { fontWeight: 700, fontSize: '15px' },
  sub:      { fontSize: '12px', color: '#6b7280' },
  proxima:  { fontSize: '13px', color: '#374151' },
  data:     { color: '#9ca3af' },
  acoes:    { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  btnLigou: {
    padding: '7px 13px', background: '#1a73e8', color: '#fff',
    border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: '13px', fontWeight: 600,
  },
  btnAcao: {
    padding: '7px 13px', background: '#f3f4f6', color: '#374151',
    border: '1px solid #e5e7eb', borderRadius: 8, cursor: 'pointer', fontSize: '13px',
  },
  btnReatribuir: {
    padding: '7px 13px', background: '#faf5ff', color: '#7c3aed',
    border: '1px solid #c4b5fd', borderRadius: 8, cursor: 'pointer', fontSize: '13px',
  },
}
