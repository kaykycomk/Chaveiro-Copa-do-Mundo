const somenteDigitos = valor => String(valor ?? "").replace(/\D/g, "")

// "1" e "001" são o mesmo número: completa com zeros antes de salvar
const completarZeros = (valor, tamanho) =>
  somenteDigitos(valor).replace(/^0+(?=\d)/, "").padStart(tamanho, "0")

const formatarCPF = cpf =>
  somenteDigitos(cpf).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4")

function validarCPF(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false
  return [9, 10].every(tamanho => {
    let soma = 0
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i)
    const resto = (soma * 10) % 11
    return (resto === 10 ? 0 : resto) === Number(cpf[tamanho])
  })
}

// Devolve { registro } pronto para salvar ou { erro, campo }
function lerRegistro(corpo) {
  const { ecf, cupom, cpf } = corpo ?? {}
  const numero = (valor, maximo) => typeof valor === "string" && new RegExp(`^\\d{1,${maximo}}$`).test(valor.trim())

  if (!numero(ecf, 6)) return { erro: "Informe o ECF, só com números.", campo: "ecf" }
  if (!numero(cupom, 9)) return { erro: "Informe o cupom, só com números.", campo: "cupom" }
  if (typeof cpf !== "string" || !/^[\d.\-\s]+$/.test(cpf) || !validarCPF(somenteDigitos(cpf))) {
    return { erro: "CPF inválido. Confira os números.", campo: "cpf" }
  }
  return { registro: { ecf: completarZeros(ecf, 3), cupom: completarZeros(cupom, 6), cpf: somenteDigitos(cpf) } }
}

module.exports = { formatarCPF, lerRegistro, validarCPF }
