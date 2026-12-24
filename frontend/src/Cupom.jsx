import { useRef, useState } from "react"
import { completarZeros, formatarCPF, somenteDigitos, validarCPF } from "./formatos"

const VAZIO = { ecf: "", cupom: "", cpf: "" }

function validar(form) {
  const erros = {}
  if (!somenteDigitos(form.ecf)) erros.ecf = "Informe o número do ECF."
  if (!somenteDigitos(form.cupom)) erros.cupom = "Informe o número do cupom."
  const cpf = somenteDigitos(form.cpf)
  if (!cpf) erros.cpf = "Informe o CPF do cliente."
  else if (cpf.length < 11) erros.cpf = "Faltam números no CPF. São 11 no total."
  else if (!validarCPF(cpf)) erros.cpf = "CPF inválido. Confira os números com o cliente."
  return erros
}

function Campo({ id, rotulo, erro, avisoId, ref, ...props }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} ref={ref} inputMode="numeric" autoComplete="off"
        aria-invalid={Boolean(erro) || Boolean(avisoId)}
        aria-describedby={erro ? `${id}-erro` : avisoId} {...props} />
      {erro && <p className="erro-campo" id={`${id}-erro`}>{erro}</p>}
    </div>
  )
}

export default function Cupom({ aoRegistrar }) {
  const [form, setForm] = useState(VAZIO)
  const [erros, setErros] = useState({})
  const [resultado, setResultado] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const ecfRef = useRef(null)
  const cupomRef = useRef(null)
  const cpfRef = useRef(null)

  function focar(campo) {
    const refs = { ecf: ecfRef, cupom: cupomRef, cpf: cpfRef }
    refs[campo]?.current?.focus()
  }

  function mudar(campo, valor) {
    const novo = { ...form, [campo]: valor }
    setForm(novo)
    setResultado(null)
    // Um erro já mostrado some assim que o campo fica certo
    if (erros[campo]) setErros({ ...erros, [campo]: validar(novo)[campo] })
  }

  function mudarCPF(e) {
    const { value, selectionStart } = e.target
    // Formata só quando o cursor está no fim, para não atrapalhar correções no meio
    mudar("cpf", selectionStart === value.length ? formatarCPF(value) : value)
  }

  // Usa o valor atual: ao limpar o cupom depois de registrar, o campo também perde o foco
  function arrumar(campo, funcao) {
    setForm(atual => ({ ...atual, [campo]: funcao(atual[campo]) }))
  }

  function sairDoCPF() {
    if (!form.cpf) return
    arrumar("cpf", formatarCPF)
    setErros(atuais => ({ ...atuais, cpf: validar(form).cpf }))
  }

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return

    const novosErros = validar(form)
    setErros(novosErros)
    const primeiro = ["ecf", "cupom", "cpf"].find(c => novosErros[c])
    if (primeiro) {
      setResultado(null)
      return focar(primeiro)
    }

    setEnviando(true)
    const retorno = await aoRegistrar({
      ecf: completarZeros(form.ecf, 3),
      cupom: completarZeros(form.cupom, 6),
      cpf: somenteDigitos(form.cpf),
    })
    setEnviando(false)
    setResultado(retorno)

    if (retorno.ok) {
      setForm(VAZIO)
      focar("ecf")
    } else {
      focar(retorno.campo)
    }
  }

  const avisoEm = campo => resultado?.campo === campo ? "resultado" : undefined

  return (
    <form className="cupom" onSubmit={enviar} noValidate aria-labelledby="titulo-cupom">
      <div className="cupom-dados">
        <h2 id="titulo-cupom">Registrar participação</h2>
        <div className="linha">
          <Campo id="ecf" rotulo="ECF" ref={ecfRef} autoFocus maxLength={6} placeholder="001"
            value={form.ecf} erro={erros.ecf} avisoId={avisoEm("ecf")}
            onChange={e => mudar("ecf", somenteDigitos(e.target.value))}
            onBlur={() => arrumar("ecf", v => completarZeros(v, 3))} />
          <Campo id="cupom" rotulo="Cupom" ref={cupomRef} maxLength={9} placeholder="000123"
            value={form.cupom} erro={erros.cupom} avisoId={avisoEm("cupom")}
            onChange={e => mudar("cupom", somenteDigitos(e.target.value))}
            onBlur={() => arrumar("cupom", v => completarZeros(v, 6))} />
        </div>
        <Campo id="cpf" rotulo="CPF do cliente" ref={cpfRef} placeholder="000.000.000-00"
          value={form.cpf} erro={erros.cpf} avisoId={avisoEm("cpf")}
          onChange={mudarCPF} onBlur={sairDoCPF} />
        <button className="registrar" type="submit" disabled={enviando}>
          {enviando ? "Registrando..." : "Registrar"}
        </button>
      </div>

      <div className="canhoto" id="resultado" role="status">
        {resultado ? (
          <>
            <strong key={resultado.chave} className={`carimbo ${resultado.ok ? "aprovado" : "recusado"}`}>
              {resultado.titulo}
            </strong>
            <p>{resultado.texto}</p>
          </>
        ) : (
          <p className="dica">O ECF e o número do cupom estão impressos no cupom fiscal do cliente.</p>
        )}
      </div>
    </form>
  )
}
