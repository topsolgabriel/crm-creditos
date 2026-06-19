import { useState, useEffect } from 'react'
import Modal from './Modal'
import { useAuth } from '../contexts/AuthContext'
import { registrarAcaoCompleta } from '../services/acoes'
import { sugerirProximaAcao } from '../utils/cadencia'
import { formatarDataRelativa } from '../utils/agenda'
import { TIPOS_ACAO_LABELS, RESULTADOS_POR_TIPO } from '../constants'

/**
 * @prop {object} lead
 * @prop {string} [tipoInicial]  - pré-seleciona o tipo (ex: 'ligacao')
 * @prop {() => void} onFechar
 * @prop {() => void} onSalvo
 */
export default function ModalAcao({ lead, tipoInicial = '', onFechar, onSalvo }) {
  const { usuario } = useAuth()
  const [tipo,             setTipo]             = useState(tipoInicial)
  const [resultado,        setResultado]         = useState('')
  const [comentario,       setComentario]        = useState('')
  const [sugestao,         setSugestao]          = useState(null)
  const [aplicarSugestao,  setAplicarSugestao]   = useState(true)
  const [enviando,         setEnviando]          = useState(false)
  const [erro,             setErro]              = useState('')

  const resultados           = tipo ? RESULTADOS_POR_TIPO[tipo] ?? {} : {}
  const comentarioObrigatorio = lead.etapa === 'negociacao'

  useEffect(() => {
    if (tipo && resultado) {
      setSugestao(sugerirProximaAcao(tipo, resultado))
    } else {
      setSugestao(null)
    }
  }, [tipo, resultado])

  function onTipoChange(e) {
    setTipo(e.target.value)
    setResultado('')
    setSugestao(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await registrarAcaoCompleta(
        lead.id,
        { tipo, resultado, comentario, etapa: lead.etapa },
        usuario.uid,
        aplicarSugestao && sugestao ? sugestao : null,
      )
      onSalvo?.()
      onFechar()
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={`Registrar ação — ${lead.nome}`} onFechar={onFechar}>
      <form onSubmit={handleSubmit} style={s.form}>

        <label style={s.label}>Tipo *</label>
        <select style={s.input} value={tipo} onChange={onTipoChange} required>
          <option value="">— selecione —</option>
          {Object.entries(TIPOS_ACAO_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>

        {tipo && (
          <>
            <label style={s.label}>Resultado *</label>
            <select style={s.input} value={resultado} onChange={(e) => setResultado(e.target.value)} required>
              <option value="">— selecione —</option>
              {Object.entries(resultados).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </>
        )}

        <label style={s.label}>
          Comentário {comentarioObrigatorio ? '*' : '(opcional)'}
        </label>
        <textarea
          style={{ ...s.input, resize: 'vertical' }}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          rows={2}
          required={comentarioObrigatorio}
          placeholder={comentarioObrigatorio ? 'Obrigatório em negociação' : 'Ex: Perguntou sobre prazo de adesão'}
        />

        {sugestao && (
          <label style={s.sugestao}>
            <input
              type="checkbox"
              checked={aplicarSugestao}
              onChange={(e) => setAplicarSugestao(e.target.checked)}
            />
            <span>
              Agendar: <strong>{sugestao.acao}</strong>{' '}
              em <strong>{formatarDataRelativa(sugestao.data)}</strong>
            </span>
          </label>
        )}

        {erro && <p style={s.erro}>{erro}</p>}

        <button type="submit" disabled={enviando} style={s.btn}>
          {enviando ? 'Salvando…' : 'Salvar ação'}
        </button>
      </form>
    </Modal>
  )
}

const s = {
  form:    { display: 'flex', flexDirection: 'column', gap: 8 },
  label:   { fontSize: '13px', fontWeight: 600, marginTop: 4 },
  input:   { padding: '9px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: '14px' },
  sugestao:{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 12px',
             background: '#eff6ff', borderRadius: 8, fontSize: '13px', cursor: 'pointer', marginTop: 4 },
  btn:     { marginTop: 8, padding: '12px', background: '#1a73e8', color: '#fff',
             border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '15px' },
  erro:    { color: '#dc2626', fontSize: '13px', margin: 0 },
}
