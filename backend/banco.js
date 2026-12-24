const fs = require("node:fs")
const path = require("node:path")
const Database = require("better-sqlite3")

const BACKUPS_GUARDADOS = 30

function abrirBanco(arquivo) {
  const db = new Database(arquivo)
  db.exec(`
    CREATE TABLE IF NOT EXISTS registros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ecf TEXT NOT NULL,
      cupom TEXT NOT NULL,
      cpf TEXT NOT NULL UNIQUE,
      criado_em TEXT NOT NULL,
      UNIQUE(ecf, cupom)
    )
  `)

  const listar = db.prepare("SELECT * FROM registros ORDER BY id")
  const inserir = db.prepare("INSERT INTO registros (ecf, cupom, cpf, criado_em) VALUES (@ecf, @cupom, @cpf, @criado_em)")
  // Registros antigos podem ter pontuação no CPF ou números sem os zeros à esquerda
  const porCPF = db.prepare(`
    SELECT ecf, cupom FROM registros
    WHERE replace(replace(replace(cpf, '.', ''), '-', ''), ' ', '') = ?
  `)
  const porCupom = db.prepare(`
    SELECT id FROM registros
    WHERE ltrim(trim(ecf), '0') = ltrim(?, '0') AND ltrim(trim(cupom), '0') = ltrim(?, '0')
  `)

  const registrar = db.transaction(registro => {
    const anterior = porCPF.get(registro.cpf)
    if (anterior) {
      return { erro: `Este CPF já participou com o cupom ${anterior.cupom}, ECF ${anterior.ecf}.`, campo: "cpf" }
    }
    if (porCupom.get(registro.ecf, registro.cupom)) {
      return { erro: "Este cupom já foi usado em outra participação.", campo: "cupom" }
    }
    inserir.run({ ...registro, criado_em: new Date().toLocaleString("pt-BR") })
    return {}
  })

  return {
    listar: () => listar.all(),
    registrar: registro => registrar.immediate(registro),
    copiarPara: destino => db.backup(destino),
    fechar: () => db.close(),
  }
}

// Uma cópia por dia, atualizada enquanto o sistema estiver aberto
async function fazerBackup(banco, pasta) {
  if (banco.listar().length === 0) return null
  fs.mkdirSync(pasta, { recursive: true })

  const agora = new Date()
  const dia = [agora.getFullYear(), agora.getMonth() + 1, agora.getDate()].map(n => String(n).padStart(2, "0")).join("-")
  const destino = path.join(pasta, `promocao-${dia}.db`)
  const temporario = path.join(pasta, "em-andamento.db")
  await banco.copiarPara(temporario)
  fs.renameSync(temporario, destino)

  fs.readdirSync(pasta)
    .filter(nome => /^promocao-\d{4}-\d{2}-\d{2}\.db$/.test(nome))
    .sort()
    .slice(0, -BACKUPS_GUARDADOS)
    .forEach(nome => fs.unlinkSync(path.join(pasta, nome)))
  return destino
}

module.exports = { abrirBanco, fazerBackup }
