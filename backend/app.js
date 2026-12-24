const express = require("express")
const cors = require("cors")
const { lerRegistro } = require("./validacao")
const { gerarRelatorio } = require("./relatorio")

const HOST_LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/
const ORIGEM_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

function criarApp(banco) {
  const app = express()
  app.disable("x-powered-by")

  // Os registros têm CPF: só páginas abertas neste computador podem acessar
  app.use((req, res, next) => {
    const { host = "", origin } = req.headers
    if (!HOST_LOCAL.test(host) || (origin && !ORIGEM_LOCAL.test(origin))) {
      return res.status(403).json({ erro: "Acesso permitido só neste computador." })
    }
    res.set("Cache-Control", "no-store")
    next()
  })
  app.use(cors({ origin: ORIGEM_LOCAL }))
  app.use(express.json({ limit: "10kb" }))

  app.get("/registros", (req, res) => {
    res.json(banco.listar())
  })

  app.post("/registros", (req, res) => {
    const { registro, erro, campo } = lerRegistro(req.body)
    if (erro) return res.status(400).json({ erro, campo })

    const repetido = banco.registrar(registro)
    if (repetido.erro) return res.status(409).json(repetido)

    res.status(201).json({ mensagem: "Registro realizado com sucesso!" })
  })

  app.get("/exportar-pdf", (req, res) => {
    const registros = banco.listar()
    const data = new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")
    res.setHeader("Content-Type", "application/pdf")
    res.setHeader("Content-Disposition", `attachment; filename="powerade_${data}.pdf"`)
    gerarRelatorio(registros, res)
  })

  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro)
    if (erro.status >= 400 && erro.status < 500) {
      return res.status(erro.status).json({ erro: "Os dados enviados não puderam ser lidos." })
    }
    console.error(erro)
    res.status(500).json({ erro: "Erro no servidor. O registro não foi salvo." })
  })

  return app
}

module.exports = { criarApp }
