import { useEffect, useState } from 'react'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '../firebase/config'
import Modal from './Modal'

const ICONES = {
  criacao:         '🌱',
  campo_alterado:  '✏️',
  etapa_alterada:  '➡️',
  reatribuicao:    '🔁',
  acao_registrada: '📞',
  reagendamento:   '📅',
  anexo_adicionado:'📎',
  ganho:           '✅',
  perdido:         '❌',
  reaberto:        '🔄',
}

const TIPOS_LABELS = {
  criacao:         'Lead criado',
  campo_alterado:  'Campo alterado',
  etapa_alterada:  'Etapa avançada',
  reatribuicao:    'Reatribuído',
  acao_registrada: 'Ação registrada',
  reagendamento:   'Reagendado',
  anexo_adicionado:'Anexo adicionado',
  ganho:           'Marcado como Ganho',
  perdido:         'Marcado como Perdido',
  reaberto:        'Lead reaberto',
}

function formatarTs(ts) {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit' })
}

export default function ModalHistorico({ lead, onFechar }) {
  const [historico, setHistorico] = useState([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    getDocs(query(
      collection(db, 'leads', lead.id, 'historico'),
      orderBy('criadoEm', 'asc')
    ))
      .then((snap) => setHistorico(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .finally(() => setCarregando(false))
  }, [lead.id])

  return (
    <Modal titulo={`Histórico — ${lead.nome}`} onFechar={onFechar}>
      {carregando && <p style={{ color: '#9ca3af', fontSize: '13px' }}>Carregando…</p>}
      {!carregando && !historico.length && (
        <p style={{ color: '#9ca3af', fontSize: '13px' }}>Nenhum registro encontrado.</p>
      )}
      <ol style={s.lista}>
        {historico.map((item, idx) => (
          <li key={item.id} style={s.item}>
            <div style={s.dot}>
              <span style={s.icone}>{ICONES[item.tipo] ?? '•'}</span>
              {idx < historico.length - 1 && <div style={s.linha} />}
            </div>
            <div style={s.conteudo}>
              <span style={s.label}>{TIPOS_LABELS[item.tipo] ?? item.tipo}</span>
              {item.campo && (
                <span style={s.detalhe}>
                  {item.campo}: {String(item.valorAnterior ?? '—')} → {String(item.valorNovo ?? '—')}
                </span>
              )}
              {item.tipo === 'acao_registrada' && item.valorNovo && (
                <span style={s.detalhe}>
                  {item.valorNovo.tipo} · {item.valorNovo.resultado}
                  {item.valorNovo.comentario && ` · "${item.valorNovo.comentario}"`}
                </span>
              )}
              <span style={s.tempo}>{formatarTs(item.criadoEm)}</span>
            </div>
          </li>
        ))}
      </ol>
    </Modal>
  )
}

const s = {
  lista:    { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' },
  item:     { display: 'flex', gap: 10, paddingBottom: 16, position: 'relative' },
  dot:      { display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 },
  icone:    { fontSize: '18px', lineHeight: 1 },
  linha:    { flex: 1, width: 2, background: '#e5e7eb', marginTop: 4, minHeight: 12 },
  conteudo: { display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 1 },
  label:    { fontSize: '13px', fontWeight: 600, color: '#111827' },
  detalhe:  { fontSize: '12px', color: '#6b7280', wordBreak: 'break-word' },
  tempo:    { fontSize: '11px', color: '#9ca3af' },
}
