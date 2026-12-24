import { useEffect, useState } from "react"
import Cupom from "./Cupom"
import Registros from "./Registros"
import { completarZeros, somenteDigitos } from "./formatos"

const API = "http://localhost:3001"
const ATUALIZAR_A_CADA = 15000

async function buscarRegistros() {
  const resposta = await fetch(`${API}/registros`)
  if (!resposta.ok) throw new Error("Falha ao carregar registros")
  return resposta.json()
}

export default function App() {
  const [registros, setRegistros] = useState([])
  const [situacao, setSituacao] = useState("carregando")
  const [destaque, setDestaque] = useState(null)

  function receber(dados) {
    setRegistros(dados)
    setSituacao("pronto")
  }

  function carregar() {
    return buscarRegistros().then(receber).catch(() => setSituacao("erro"))
  }

  // Mantém a lista em dia com registros feitos em outra aba ou computador
  useEffect(() => {
    let ativo = true
    const atualizar = () => {
      if (document.hidden) return
      buscarRegistros()
        .then(dados => ativo && receber(dados))
        .catch(() => ativo && setSituacao("erro"))
    }
    atualizar()
    const relogio = setInterval(atualizar, ATUALIZAR_A_CADA)
    document.addEventListener("visibilitychange", atualizar)
    return () => {
      ativo = false
      clearInterval(relogio)
      document.removeEventListener("visibilitychange", atualizar)
    }
  }, [])

  async function registrar(novo) {
    const chave = Date.now()
    const recusar = (texto, campo, repetido) => {
      setDestaque(repetido ? { id: repetido.id, tipo: "repetido" } : null)
      return { ok: false, chave, titulo: "Recusado", texto, campo }
    }

    try {
      // Confere com a lista mais recente. Registros antigos podem ter sido
      // salvos com pontuação no CPF ou sem os zeros do cupom.
      const atuais = await buscarRegistros()
      receber(atuais)

      const mesmoCPF = atuais.find(r => somenteDigitos(r.cpf) === novo.cpf)
      if (mesmoCPF) {
        return recusar(`Este CPF já participou com o cupom ${mesmoCPF.cupom}, ECF ${mesmoCPF.ecf}.`, "cpf", mesmoCPF)
      }
      const mesmoCupom = atuais.find(r =>
        completarZeros(r.ecf, 3) === novo.ecf && completarZeros(r.cupom, 6) === novo.cupom)
      if (mesmoCupom) return recusar("Este cupom já foi usado em outra participação.", "cupom", mesmoCupom)

      const resposta = await fetch(`${API}/registros`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novo),
      })
      const retorno = await resposta.json()
      if (!resposta.ok) return recusar(retorno.erro, "cpf")

      const depois = await buscarRegistros()
      receber(depois)
      const salvo = depois.find(r => r.cpf === novo.cpf)
      setDestaque(salvo ? { id: salvo.id, tipo: "novo" } : null)
      return { ok: true, chave, titulo: "Registrado", texto: `Cupom ${novo.cupom}, ECF ${novo.ecf}. Entregue 1 chaveiro.` }
    } catch {
      setSituacao("erro")
      setDestaque(null)
      return { ok: false, chave, titulo: "Não registrado", texto: "Sem conexão com o servidor. Abra o iniciar.bat e tente de novo." }
    }
  }

  return (
    <div className="pagina">
      <header>
        <h1>Chaveiro Copa do Mundo</h1>
        <p>1 registro por CPF, 1 chaveiro por cliente.{" "}
          {situacao === "pronto" && <strong>{registros.length.toLocaleString("pt-BR")} {registros.length === 1 ? "registro" : "registros"} até agora.</strong>}
        </p>
      </header>
      <main>
        <Cupom aoRegistrar={registrar} />
        <Registros registros={registros} situacao={situacao} destaque={destaque}
          exportarUrl={`${API}/exportar-pdf`} aoTentarDeNovo={carregar} />
      </main>
    </div>
  )
}
