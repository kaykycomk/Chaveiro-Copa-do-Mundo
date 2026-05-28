import { useState } from "react"
import { useEffect } from "react"

export default function App() {

  const [cupom, setCupom] = useState ("")
  const [ecf, setEcf] = useState ("")
  const [cpf, setCpf] = useState ("")
  const [feedback, setFeedback] = useState ("")
  const [registros, setRegistros] = useState ([])
  
  useEffect(() => {
    carregarRegistros()
  }, [])

  function carregarRegistros() {
  fetch("http://localhost:3001/registros")
    .then(res => res.json())
    .then(dados => setRegistros(dados))
}

  async function handleSubmit (){
    if (!validarCPF(cpf)) {
      setFeedback("CPF inválido.")
      return
}

  const resposta = await fetch("http://localhost:3001/registros", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ecf, cupom, cpf })
})
  const dados = await resposta.json()
  console.log(dados)
    if (resposta.ok) {
    setFeedback(dados.mensagem)
    setCupom("")
    setEcf("")
    setCpf("")
    carregarRegistros()
  } else {
    setFeedback(dados.erro)
}
  }

return (
  <div className="container">

    <div className="header">
      <div className="badge">PROMOÇÃO</div>
      <h1>⚡ Chaveiro Copa do Mundo</h1>
      <p className="subtitulo">1 registro por CPF • 1 chaveiro por cliente</p>
    </div>

    <div className="stats">
      <div className="stat-card">
        <span className="stat-icon">🧾</span>
        <span className="stat-num">{registros.length}</span>
        <span className="stat-label">Registros</span>
      </div>
    </div>

    <div className="card">
      <h2>Registrar Participação</h2>

      <div className="linha">
        <div className="campo">
          <label>ECF</label>
          <input className="input" placeholder="001" value={ecf} onChange={e => setEcf(e.target.value)} />
        </div>
        <div className="campo grande">
          <label>Cupom</label>
          <input className="input" placeholder="000123" value={cupom} onChange={e => setCupom(e.target.value)} />
        </div>
      </div>

      <div className="campo">
        <label>CPF do cliente</label>
        <input className="input" placeholder="000.000.000-00" value={cpf} onChange={e => setCpf(e.target.value)} />
      </div>

      <button className="botao" onClick={handleSubmit}>Registrar</button>

      {feedback && <p className="feedback">{feedback}</p>}
    </div>

    {registros.length > 0 && (
      <div className="lista">
        <h3>Registros recentes</h3>
          <div style={{display: "flex", gap: 8}}>
            <button className="botao-exportar" onClick={() => window.open("http://localhost:3001/exportar-pdf")}>
              ⬇ PDF
            </button>
          </div>
        {registros.map(registro => (
          <div key={registro.id} className="lista-item">
            <div className="lista-info">
              <span className="lista-cpf">{registro.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")}</span>
              <span className="lista-detalhe">ECF {registro.ecf} • Cupom {registro.cupom}</span>
            </div>
          </div>
        ))}
      </div>
    )}

  </div>
)}

function validarCPF (cpf){
  const digits = cpf.replace(/\D/g, "")

  if (digits.length !== 11) return false
  if (/^(\d)\1{10}$/.test(digits)) return false

  let soma = 0
  for (let i = 0; i < 9; i++) {
    soma += parseInt(digits[i]) * (10 - i)
  }
  let resto = (soma * 10) % 11
  if (resto >= 10) resto = 0
  if (resto !== parseInt(digits[9])) return false  

  soma = 0
  for (let i = 0; i < 10; i++) {
    soma += parseInt(digits[i]) * (11 - i)
  }
  resto = (soma * 10) % 11
  if (resto >= 10) resto = 0
  if (resto !== parseInt(digits[10])) return false

  return true
}

