import { useEffect, useState, useCallback } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'
import { listarLeads } from '../services/leads'
import { carregarAcoesLog, calcularLeading, calcularLagging, calcularForecast,
         calcularVelocidade, calcularRankings, dadosGraficos } from '../services/analytics'
import GraficoBarras from '../components/GraficoBarras'
import GraficoPizza from '../components/GraficoPizza'

const ABAS = ['Leading', 'Lagging', 'Forecast', 'Velocidade', 'Rankings', 'Gráficos']

const CORES = ['#1a73e8','#059669','#d97706','#dc2626','#9333ea','#0891b2','#6b7280','#f97316']

function moeda(v) {
  if (!v) return 'R$ 0'
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })
}

export default function DashboardV2() {
  const { usuario } = useAuth()
  const isAdmin = usuario.role === 'admin'

  const [leads,       setLeads]       = useState([])
  const [acoesLog,    setAcoesLog]    = useState([])
  const [vendedores,  setVendedores]  = useState({})  // { uid: nome }
  const [carregando,  setCarregando]  = useState(true)
  const [aba,         setAba]         = useState('Leading')

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const [leadsData, acoesData] = await Promise.all([
        listarLeads({ role: usuario.role, uid: usuario.uid }),
        carregarAcoesLog({ role: usuario.role, uid: usuario.uid }, 30),
      ])
      setLeads(leadsData)
      setAcoesLog(acoesData)

      if (isAdmin) {
        const snap = await getDocs(query(collection(db, 'users'), where('ativo', '==', true)))
        const map = {}
        snap.docs.forEach((d) => { map[d.id] = d.data().nome ?? d.id })
        setVendedores(map)
      } else {
        setVendedores({ [usuario.uid]: usuario.nome })
      }
    } finally {
      setCarregando(false)
    }
  }, [usuario, isAdmin])

  useEffect(() => { carregar() }, [carregar])

  if (carregando) return <Tela><p style={{ textAlign:'center', color:'#9ca3af', padding: '60px 0' }}>Carregando…</p></Tela>

  const leading   = calcularLeading(leads, acoesLog)
  const lagging   = calcularLagging(leads)
  const forecast  = calcularForecast(leads)
  const velocidade= calcularVelocidade(leads)
  const rankings  = calcularRankings(leads, acoesLog)
  const graficos  = dadosGraficos(leads, acoesLog)

  function nomeVendedor(uid) { return vendedores[uid] ?? uid?.slice(0, 8) ?? '—' }

  function rankList(obj, label = 'qtd') {
    return Object.entries(obj)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([uid, v], i) => ({ pos: i + 1, nome: nomeVendedor(uid), valor: v, label }))
  }

  return (
    <Tela>
      {/* Tabs horizontais */}
      <div style={s.abas}>
        {ABAS.map((a) => (
          <button key={a} style={{ ...s.aba, ...(aba === a ? s.abaAtiva : {}) }} onClick={() => setAba(a)}>
            {a}
          </button>
        ))}
      </div>

      <div style={s.corpo}>

        {/* ─── LEADING ───────────────────────────────────────────── */}
        {aba === 'Leading' && (
          <div style={s.secao}>
            <p style={s.descricao}>Indicadores de processo — gestão diária</p>

            <div style={s.kpis}>
              <Kpi label="Sem próx. ação"  valor={leading.semProximaAcao}                   cor="#dc2626" />
              <Kpi label="% Quentes c/ proposta" valor={`${leading.pctPropostaQuentes}%`}  cor="#d97706" />
              <Kpi label="Tempo médio 1º contato" valor={`${leading.mediaTemp1oContato}d`}  cor="#1a73e8" />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Ações por vendedor (últimos 7 dias)</p>
              <GraficoBarras
                cor="#1a73e8"
                dados={Object.entries(leading.acoesPorVendedor)
                  .sort(([, a], [, b]) => b - a)
                  .map(([uid, v]) => ({ label: nomeVendedor(uid), valor: v }))}
              />
            </div>
          </div>
        )}

        {/* ─── LAGGING ───────────────────────────────────────────── */}
        {aba === 'Lagging' && (
          <div style={s.secao}>
            <p style={s.descricao}>Resultados — retrospectivo</p>

            <div style={s.kpis}>
              <Kpi label="Total leads"    valor={lagging.total}                cor="#6b7280" />
              <Kpi label="Ganhos"         valor={lagging.ganhos}               cor="#059669" />
              <Kpi label="Perdidos"       valor={lagging.perdidos}             cor="#dc2626" />
              <Kpi label="Conversão geral" valor={`${lagging.conversaoGeral}%`} cor="#1a73e8" />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Leads por etapa (abertos)</p>
              <GraficoBarras dados={Object.entries(lagging.porEtapa).map(([k, v], i) =>
                ({ label: k, valor: v, cor: CORES[i] }))} />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Conversão por vendedor (%)</p>
              <GraficoBarras cor="#059669"
                dados={Object.entries(lagging.conversaoPorVendedor)
                  .sort(([, a], [, b]) => b.pct - a.pct)
                  .map(([uid, { pct }]) => ({ label: nomeVendedor(uid), valor: pct }))} />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Ganhos por vendedor</p>
              <GraficoBarras cor="#059669"
                dados={Object.entries(lagging.ganhosPorVendedor)
                  .sort(([, a], [, b]) => b - a)
                  .map(([uid, v]) => ({ label: nomeVendedor(uid), valor: v }))} />
            </div>
          </div>
        )}

        {/* ─── FORECAST ──────────────────────────────────────────── */}
        {aba === 'Forecast' && (
          <div style={s.secao}>
            <p style={s.descricao}>Pipeline ponderado — probabilidade × valor do contrato</p>

            <div style={s.kpis}>
              <Kpi label="Pipeline total (ponderado)" valor={moeda(forecast.totalPonderado)} cor="#1a73e8" grande />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Pipeline por vendedor (R$)</p>
              <GraficoBarras cor="#1a73e8"
                dados={Object.entries(forecast.porVendedor)
                  .sort(([, a], [, b]) => b - a)
                  .map(([uid, v]) => ({ label: nomeVendedor(uid), valor: Math.round(v) }))} />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Probabilidades por etapa</p>
              <div style={{ fontSize: '13px', color: '#6b7280', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Lead → 10% do valorContrato</span>
                <span>Qualificação → 30%</span>
                <span>Negociação → 60%</span>
                <span>Ganho → 100%</span>
              </div>
            </div>
          </div>
        )}

        {/* ─── VELOCIDADE ────────────────────────────────────────── */}
        {aba === 'Velocidade' && (
          <div style={s.secao}>
            <p style={s.descricao}>Tempo médio (dias) entre etapas do funil</p>

            <div style={s.kpis}>
              <Kpi label="Lead → Qualificação"       valor={`${velocidade.mediaLeadParaQualificacao}d`}     cor="#d97706" />
              <Kpi label="Qualif. → Negociação"      valor={`${velocidade.mediaQualificacaoParaNegociacao}d`} cor="#1a73e8" />
              <Kpi label="Negoc. → Ganho"            valor={`${velocidade.mediaNegociacaoParaGanho}d`}      cor="#059669" />
              <Kpi label="Ciclo total (criação→ganho)" valor={`${velocidade.mediaCicloTotal}d`}             cor="#9333ea" />
              <Kpi label="Ações médias até ganhar"   valor={velocidade.mediaAcoesAteGanhar}                cor="#f97316" />
            </div>

            <p style={{ fontSize: '12px', color: '#9ca3af', margin: '8px 0 0' }}>
              Amostras: {velocidade.amostras.t1} leads para 1ª transição ·
              {velocidade.amostras.t2} para 2ª · {velocidade.amostras.t4} com ciclo completo
            </p>
          </div>
        )}

        {/* ─── RANKINGS ──────────────────────────────────────────── */}
        {aba === 'Rankings' && (
          <div style={s.secao}>
            <p style={s.descricao}>Top vendedores por categoria</p>

            <div style={s.rankings}>
              <RankCard titulo="🏆 Mais ganhos"      lista={rankList(rankings.ganhosPorV,   'ganhos')} />
              <RankCard titulo="🎯 Maior conversão"  lista={rankList(rankings.conversaoPorV,'%')} />
              <RankCard titulo="⚡ Mais ações"        lista={rankList(rankings.acoesPorV,    'ações')} />
              <RankCard titulo="📄 Mais propostas"   lista={rankList(rankings.propostasPorV,'propostas')} />
              <RankCard titulo="⚡ Contas de luz"    lista={rankList(rankings.contaLuzPorV, 'docs')} />
            </div>
          </div>
        )}

        {/* ─── GRÁFICOS ──────────────────────────────────────────── */}
        {aba === 'Gráficos' && (
          <div style={s.secao}>
            <div style={s.card}>
              <GraficoBarras titulo="Leads por etapa / status" dados={graficos.porEtapa} />
            </div>

            <div style={s.card}>
              <GraficoPizza titulo="Temperatura dos leads" dados={graficos.temp} />
            </div>

            <div style={s.card}>
              <GraficoPizza titulo="Motivos de perda" dados={graficos.motivos} />
            </div>

            <div style={s.card}>
              <GraficoBarras titulo="Leads por cidade (top 8)" dados={graficos.porCidade} cor="#9333ea" />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Cadastros por dia (14 dias)</p>
              <LinhaGrafico labels={graficos.diasLabels} valores={graficos.cadastrosPorDia} cor="#1a73e8" />
            </div>

            <div style={s.card}>
              <p style={s.cardTitulo}>Fechamentos por dia (14 dias)</p>
              <LinhaGrafico labels={graficos.diasLabels} valores={graficos.fechamentosPorDia} cor="#059669" />
            </div>
          </div>
        )}
      </div>
    </Tela>
  )
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────

function Tela({ children }) {
  return (
    <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ padding: '14px 16px', background: '#1a73e8', color: '#fff', position: 'sticky', top: 0, zIndex: 10 }}>
        <strong style={{ fontSize: '17px' }}>Dashboard</strong>
      </div>
      {children}
    </div>
  )
}

function Kpi({ label, valor, cor, grande }) {
  return (
    <div style={{ ...s.kpi, borderTop: `3px solid ${cor}` }}>
      <span style={{ ...s.kpiValor, fontSize: grande ? '22px' : '28px', color: cor }}>{valor}</span>
      <span style={s.kpiLabel}>{label}</span>
    </div>
  )
}

function RankCard({ titulo, lista }) {
  return (
    <div style={s.card}>
      <p style={s.cardTitulo}>{titulo}</p>
      {!lista.length && <p style={{ fontSize: '13px', color: '#9ca3af' }}>Sem dados</p>}
      {lista.map(({ pos, nome, valor, label }) => (
        <div key={nome} style={s.rankLinha}>
          <span style={s.rankPos}>#{pos}</span>
          <span style={s.rankNome}>{nome}</span>
          <span style={s.rankValor}>{valor} {label}</span>
        </div>
      ))}
    </div>
  )
}

function LinhaGrafico({ labels, valores, cor }) {
  const max = Math.max(...valores, 1)
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 80, overflowX: 'auto' }}>
      {labels.map((l, i) => (
        <div key={l} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flex: '0 0 30px' }}>
          <span style={{ fontSize: '9px', color: '#9ca3af' }}>{valores[i]}</span>
          <div style={{ width: '100%', background: cor, borderRadius: '3px 3px 0 0',
            height: `${Math.round((valores[i] / max) * 60)}px`, minHeight: valores[i] ? 3 : 0 }} />
          <span style={{ fontSize: '9px', color: '#9ca3af', writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}>
            {l}
          </span>
        </div>
      ))}
    </div>
  )
}

const s = {
  abas:       { display: 'flex', overflowX: 'auto', background: '#fff',
                borderBottom: '1px solid #e5e7eb', padding: '0 8px' },
  aba:        { padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: '13px', fontWeight: 600, color: '#9ca3af', whiteSpace: 'nowrap',
                fontFamily: 'system-ui, sans-serif', borderBottom: '2px solid transparent' },
  abaAtiva:   { color: '#1a73e8', borderBottomColor: '#1a73e8' },
  corpo:      { padding: '12px 12px 80px' },
  secao:      { display: 'flex', flexDirection: 'column', gap: 12 },
  descricao:  { fontSize: '13px', color: '#6b7280', margin: 0 },
  kpis:       { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 },
  kpi:        { background: '#fff', borderRadius: 10, padding: '12px 14px',
                display: 'flex', flexDirection: 'column', gap: 4,
                boxShadow: '0 1px 3px rgba(0,0,0,.06)' },
  kpiValor:   { fontWeight: 800, lineHeight: 1 },
  kpiLabel:   { fontSize: '11px', color: '#6b7280' },
  card:       { background: '#fff', borderRadius: 10, padding: '14px',
                boxShadow: '0 1px 3px rgba(0,0,0,.06)', display: 'flex', flexDirection: 'column', gap: 10 },
  cardTitulo: { fontWeight: 700, fontSize: '13px', margin: 0, color: '#374151' },
  rankings:   { display: 'flex', flexDirection: 'column', gap: 12 },
  rankLinha:  { display: 'flex', alignItems: 'center', gap: 8, fontSize: '13px',
                padding: '5px 0', borderBottom: '1px solid #f3f4f6' },
  rankPos:    { color: '#9ca3af', width: 24, flexShrink: 0, fontWeight: 700 },
  rankNome:   { flex: 1, color: '#111827' },
  rankValor:  { fontWeight: 700, color: '#1a73e8' },
}
