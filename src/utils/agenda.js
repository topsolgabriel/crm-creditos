export function hojeStr() {
  return new Date().toISOString().slice(0, 10)
}

function addDiasStr(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

const sortByData = (a, b) =>
  (a.dataProximaAcao ?? '').localeCompare(b.dataProximaAcao ?? '')

/**
 * Agrupa leads em { vencidos, hoje, semana, futuros } ordenados por dataProximaAcao.
 */
export function agruparPorAgenda(leads) {
  const hoje = hojeStr()
  const em7  = addDiasStr(7)

  const vencidos = []
  const hojeArr  = []
  const semana   = []
  const futuros  = []

  for (const lead of leads) {
    const data = lead.dataProximaAcao
    if (!data || data < hoje) {
      vencidos.push(lead)
    } else if (data === hoje) {
      hojeArr.push(lead)
    } else if (data <= em7) {
      semana.push(lead)
    } else {
      futuros.push(lead)
    }
  }

  return {
    vencidos: vencidos.sort(sortByData),
    hoje:     hojeArr.sort(sortByData),
    semana:   semana.sort(sortByData),
    futuros:  futuros.sort(sortByData),
  }
}

/**
 * "2026-06-18" → "Hoje" / "Amanhã" / "18/06/2026"
 */
export function formatarDataRelativa(dateStr) {
  if (!dateStr) return '—'
  const hoje  = hojeStr()
  const d = new Date()
  d.setDate(d.getDate() + 1)
  const amanha = d.toISOString().slice(0, 10)

  if (dateStr === hoje)   return 'Hoje'
  if (dateStr === amanha) return 'Amanhã'
  const [ano, mes, dia] = dateStr.split('-')
  return `${dia}/${mes}/${ano}`
}
