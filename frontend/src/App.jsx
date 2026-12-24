import { useEffect, useRef, useState } from "react"
import { formatarCPF, somenteDigitos, validarCPF } from "./cpf"

const API = "http://localhost:3001"
const POR_PAGINA = 50
const VAZIO = { ecf: "", cupom: "", cpf: "" }
const SEM_SERVIDOR = "Sem conexão com o servidor. Abra o iniciar.bat e tente de novo."

async function buscarRegistros() {
  const resposta = await fetch(`${API}/registros`)
  if (!resposta.ok) throw new Error("Falha ao carregar registros")
  return resposta.json()
}

export default function App() {
  const [form, setForm] = useState(VAZIO)
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [registros, setRegistros] = useState([])
  const [situacao, setSituacao] = useState("carregando")
  const [busca, setBusca] = useState("")
  const [limite, setLimite] = useState(POR_PAGINA)
  const [destaque, setDestaque] = useState(null)

  const ecfRef = useRef(null)
  const cupomRef = useRef(null)
  const cpfRef = useRef(null)

  async function carregarRegistros() {
    try {
      const dados = await buscarRegistros()
      setRegistros(dados)
      setSituacao("pronto")
      return dados
    } catch {
      setSituacao("erro")
      return null
    }
  }

  useEffect(() => {
    let ativo = true
    buscarRegistros()
      .then(dados => {
        if (!ativo) return
        setRegistros(dados)
        setSituacao("pronto")
      })
      .catch(() => ativo && setSituacao("erro"))
    return () => { ativo = false }
  }, [])

  function mudar(campo, valor) {
    setForm(atual => ({ ...atual, [campo]: valor }))
    if (aviso) setAviso(null)
    if (destaque) setDestaque(null)
  }

  // Formata só quando o cursor está no fim, para não atrapalhar correções no meio
  function mudarCPF(e) {
    const { value, selectionStart } = e.target
    mudar("cpf", selectionStart === value.length ? formatarCPF(value) : value)
  }

  function recusar(texto, campo, repetido) {
    setAviso({ tipo: "erro", texto, campo })
    if (repetido) {
      setBusca("")
      setDestaque({ id: repetido.id, tipo: "repetido" })
    }
    const campos = { ecf: ecfRef, cupom: cupomRef, cpf: cpfRef }
    campos[campo].current?.focus()
  }

  async function registrar(e) {
    e.preventDefault()
    if (enviando) return

    const ecf = form.ecf.trim()
    const cupom = form.cupom.trim()
    const cpf = somenteDigitos(form.cpf)

    if (!ecf) return recusar("Informe o ECF.", "ecf")
    if (!cupom) return recusar("Informe o número do cupom.", "cupom")
    if (!validarCPF(cpf)) return recusar("CPF inválido. Confira os números.", "cpf")

    // Compara só os dígitos: registros antigos podem ter sido salvos com pontos e traço
    const mesmoCPF = registros.find(r => somenteDigitos(r.cpf) === cpf)
    if (mesmoCPF) {
      return recusar(`Este CPF já participou com o cupom ${mesmoCPF.cupom}, ECF ${mesmoCPF.ecf}.`, "cpf", mesmoCPF)
    }
    const mesmoCupom = registros.find(r => r.ecf === ecf && r.cupom === cupom)
    if (mesmoCupom) return recusar("Este cupom já foi usado neste ECF.", "cupom", mesmoCupom)

    setEnviando(true)
    try {
      const resposta = await fetch(`${API}/registros`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ecf, cupom, cpf }),
      })
      const dados = await resposta.json()
      if (!resposta.ok) {
        setAviso({ tipo: "erro", texto: dados.erro })
        carregarRegistros()
        return
      }
      setAviso({ tipo: "ok", texto: dados.mensagem })
      setForm(VAZIO)
      setBusca("")
      const atualizados = await carregarRegistros()
      const novo = atualizados?.find(r => somenteDigitos(r.cpf) === cpf)
      if (novo) setDestaque({ id: novo.id, tipo: "novo" })
      ecfRef.current?.focus()
    } catch {
      setAviso({ tipo: "erro", texto: SEM_SERVIDOR })
    } finally {
      setEnviando(false)
    }
  }

  const termo = busca.trim()
  const digitosBusca = somenteDigitos(termo)
  const encontrados = registros
    .filter(r => !termo || r.cupom.includes(termo) || r.ecf === termo ||
      (digitosBusca && somenteDigitos(r.cpf).includes(digitosBusca)))
    .reverse()
  // O registro repetido vai para o topo, para não ficar escondido em listas longas
  if (destaque?.tipo === "repetido") {
    encontrados.sort((a, b) => (b.id === destaque.id) - (a.id === destaque.id))
  }
  const visiveis = encontrados.slice(0, limite)

  const erroEm = campo => aviso?.tipo === "erro" && aviso.campo === campo

  return (
    <>
      <header className="topo">
        <div className="topo-conteudo">
          <div>
            <h1>Chaveiro Copa do Mundo</h1>
            <p>1 registro por CPF, 1 chaveiro por cliente</p>
          </div>
          <p className="total">
            <strong>{situacao === "pronto" ? registros.length.toLocaleString("pt-BR") : "–"}</strong>
            {registros.length === 1 ? "registro" : "registros"}
          </p>
        </div>
      </header>

      <main>
        <form className="cadastro" onSubmit={registrar} noValidate>
          <h2>Registrar participação</h2>

          <div className="linha">
            <div className="campo">
              <label htmlFor="ecf">ECF</label>
              <input id="ecf" ref={ecfRef} autoFocus inputMode="numeric" autoComplete="off" placeholder="001"
                value={form.ecf} onChange={e => mudar("ecf", e.target.value)}
                aria-invalid={erroEm("ecf")} aria-describedby="aviso" />
            </div>
            <div className="campo">
              <label htmlFor="cupom">Cupom</label>
              <input id="cupom" ref={cupomRef} inputMode="numeric" autoComplete="off" placeholder="000123"
                value={form.cupom} onChange={e => mudar("cupom", e.target.value)}
                aria-invalid={erroEm("cupom")} aria-describedby="aviso" />
            </div>
          </div>

          <div className="campo">
            <label htmlFor="cpf">CPF do cliente</label>
            <input id="cpf" ref={cpfRef} inputMode="numeric" autoComplete="off" placeholder="000.000.000-00"
              value={form.cpf} onChange={mudarCPF}
              aria-invalid={erroEm("cpf")} aria-describedby="aviso" />
          </div>

          <button className="botao" type="submit" disabled={enviando}>
            {enviando ? "Registrando..." : "Registrar"}
          </button>

          <div id="aviso" role="status">
            {aviso && (
              <p className={`aviso ${aviso.tipo}`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d={aviso.tipo === "ok" ? "M7.5 12.5l3 3 6-6.5" : "M12 7v6M12 16.5v.5"} />
                </svg>
                {aviso.texto}
              </p>
            )}
          </div>
        </form>

        <section className="lista" aria-labelledby="titulo-lista">
          <div className="lista-topo">
            <h2 id="titulo-lista">Registros</h2>
            {registros.length > 0 && (
              <a className="exportar" href={`${API}/exportar-pdf`} target="_blank" rel="noopener">Exportar PDF</a>
            )}
          </div>

          {registros.length > 0 && (
            <input className="busca" type="search" aria-label="Buscar por CPF, cupom ou ECF"
              placeholder="Buscar por CPF, cupom ou ECF" value={busca}
              onChange={e => { setBusca(e.target.value); setLimite(POR_PAGINA) }} />
          )}

          {situacao === "carregando" && <p className="vazio">Carregando registros...</p>}

          {situacao === "erro" && (
            <div className="vazio" role="alert">
              <p>{SEM_SERVIDOR}</p>
              <button className="secundario" type="button" onClick={carregarRegistros}>Tentar de novo</button>
            </div>
          )}

          {situacao === "pronto" && registros.length === 0 && (
            <p className="vazio">Nenhum registro ainda. O primeiro aparece aqui assim que você registrar.</p>
          )}

          {registros.length > 0 && encontrados.length === 0 && (
            <p className="vazio">Nada encontrado para “{termo}”.</p>
          )}

          {visiveis.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th scope="col">CPF</th>
                  <th scope="col">Cupom</th>
                  <th scope="col">ECF</th>
                  <th scope="col" className="quando">Data e hora</th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map(r => (
                  <tr key={r.id} className={destaque?.id === r.id ? destaque.tipo : undefined}>
                    <td className="cpf">{formatarCPF(r.cpf)}</td>
                    <td>{r.cupom}</td>
                    <td>{r.ecf}</td>
                    <td className="quando">{r.criado_em.replace(/:\d{2}$/, "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {encontrados.length > limite && (
            <button className="secundario" type="button" onClick={() => setLimite(limite + POR_PAGINA)}>
              Mostrar mais registros
            </button>
          )}
        </section>
      </main>
    </>
  )
}
