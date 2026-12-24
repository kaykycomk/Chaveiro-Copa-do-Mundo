import { useState } from "react"
import { formatarCPF, ocultarCPF, somenteDigitos } from "./formatos"

const POR_PAGINA = 50

export default function Registros({ registros, situacao, destaque, exportarUrl, aoTentarDeNovo }) {
  const [busca, setBusca] = useState("")
  const [limite, setLimite] = useState(POR_PAGINA)
  const [mostrarCPF, setMostrarCPF] = useState(false)

  // Um novo destaque limpa a busca, para o registro não ficar escondido
  const [ultimoDestaque, setUltimoDestaque] = useState(null)
  if (destaque !== ultimoDestaque) {
    setUltimoDestaque(destaque)
    if (destaque) setBusca("")
  }

  const termo = busca.trim()
  const digitos = somenteDigitos(termo)
  const emDestaque = r => r.id === destaque?.id

  const encontrados = registros
    .filter(r => !termo ||
      (digitos && [r.cupom, r.ecf, somenteDigitos(r.cpf)].some(v => v.includes(digitos))))
    .reverse()
    .sort((a, b) => emDestaque(b) - emDestaque(a))
  const visiveis = encontrados.slice(0, limite)

  return (
    <section className="registros" aria-labelledby="titulo-registros">
      <div className="registros-topo">
        <h2 id="titulo-registros">Registros</h2>
        {registros.length > 0 && (
          <div className="acoes">
            <button type="button" className="secundario" aria-pressed={mostrarCPF}
              onClick={() => setMostrarCPF(!mostrarCPF)}>
              Mostrar CPFs
            </button>
            <a className="secundario" href={exportarUrl} target="_blank" rel="noopener">Exportar PDF</a>
          </div>
        )}
      </div>

      {situacao === "erro" && (
        <div className="recado" role="alert">
          <p>Sem conexão com o servidor. Abra o iniciar.bat e tente de novo.</p>
          <button className="secundario" type="button" onClick={aoTentarDeNovo}>Tentar de novo</button>
        </div>
      )}
      {situacao === "carregando" && <p className="recado">Carregando registros...</p>}
      {situacao === "pronto" && registros.length === 0 && (
        <p className="recado">Nenhum registro ainda. Preencha o cupom para fazer o primeiro.</p>
      )}

      {registros.length > 0 && (
        <>
          <input className="busca" type="search" inputMode="numeric" aria-label="Buscar por CPF, cupom ou ECF"
            placeholder="Buscar por CPF, cupom ou ECF" value={busca}
            onChange={e => { setBusca(e.target.value); setLimite(POR_PAGINA) }} />

          {encontrados.length === 0 ? (
            <p className="recado">Nada encontrado para “{termo}”. Confira o número ou limpe a busca.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th scope="col">CPF</th>
                  <th scope="col">Cupom</th>
                  <th scope="col">ECF</th>
                  <th scope="col" className="so-largo">Data e hora</th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map(r => {
                  const quando = r.criado_em.replace(/:\d{2}$/, "")
                  return (
                    <tr key={r.id} className={emDestaque(r) ? destaque.tipo : undefined}>
                      <td>
                        <span className="numero">{mostrarCPF ? formatarCPF(r.cpf) : ocultarCPF(r.cpf)}</span>
                        {emDestaque(r) && <span className="marca">{destaque.tipo === "novo" ? "Novo" : "Já registrado"}</span>}
                        <span className="so-estreito">{quando}</span>
                      </td>
                      <td className="numero">{r.cupom}</td>
                      <td className="numero">{r.ecf}</td>
                      <td className="so-largo">{quando}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}

          {encontrados.length > limite && (
            <button className="secundario mais" type="button" onClick={() => setLimite(limite + POR_PAGINA)}>
              Mostrar mais registros
            </button>
          )}
        </>
      )}
    </section>
  )
}
