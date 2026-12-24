export function somenteDigitos(valor) {
  return valor.replace(/\D/g, "")
}

export function formatarCPF(valor) {
  return somenteDigitos(valor)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2")
}

export function validarCPF(cpf) {
  const digits = somenteDigitos(cpf)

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
  return resto === parseInt(digits[10])
}

export function ocultarCPF(valor) {
  const d = somenteDigitos(valor)
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : "***"
}

// "1" e "001" são o mesmo número: completa com zeros antes de salvar e comparar
export function completarZeros(valor, tamanho) {
  const d = somenteDigitos(valor).replace(/^0+(?=\d)/, "")
  return d && d.padStart(tamanho, "0")
}
