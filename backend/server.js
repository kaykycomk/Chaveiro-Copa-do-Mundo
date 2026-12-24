const path = require("node:path")
const { abrirBanco, fazerBackup } = require("./banco")
const { criarApp } = require("./app")

const PORTA = 3001
const UMA_HORA = 60 * 60 * 1000

// Caminhos fixos nesta pasta, não importa de onde o servidor foi iniciado
const banco = abrirBanco(path.join(__dirname, "promocao.db"))
const pastaBackups = path.join(__dirname, "backups")

function backup() {
  fazerBackup(banco, pastaBackups).catch(erro => console.error("Não foi possível fazer o backup:", erro.message))
}

criarApp(banco).listen(PORTA, "127.0.0.1", erro => {
  if (erro) {
    console.error(erro.code === "EADDRINUSE"
      ? `A porta ${PORTA} já está em uso. O sistema já deve estar aberto.`
      : `Não foi possível iniciar: ${erro.message}`)
    process.exit(1)
  }
  console.log(`Servidor rodando na porta ${PORTA}`)
  backup()
  setInterval(backup, UMA_HORA)
})
