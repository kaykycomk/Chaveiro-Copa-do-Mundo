const express = require("express")
const app = express()
app.use(express.json())
const cors = require("cors")
app.use(cors())
const Database = require("better-sqlite3")
const db = new Database("promocao.db")
const PDFDocument = require("pdfkit")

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

app.listen(3001, () => {
  console.log("Servidor rodando na porta 3001")
})

app.get("/registros", (req, res) => {
  const registros = db.prepare("SELECT * FROM registros").all()
  res.json(registros)
})

app.post("/registros", (req, res) => {
    const { ecf, cupom, cpf } = req.body
    const criado_em = new Date().toLocaleString("pt-BR")

    try {
        db.prepare("INSERT INTO registros (ecf, cupom, cpf, criado_em) VALUES (?, ?, ?, ?)").run(ecf, cupom, cpf, criado_em)
        res.status(201).json({ mensagem: "Registro realizado com sucesso!" })
    } catch (erro) {
        res.status(409).json({ erro: "CPF ou cupom já registrado." })
    }   
})

app.get("/exportar-pdf", (req, res) => {
  const rows = db.prepare("SELECT ecf, cupom, cpf, criado_em FROM registros ORDER BY id ASC").all()

  const doc = new PDFDocument({ margin: 50, size: "A4" })
  const data = new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")

  res.setHeader("Content-Type", "application/pdf")
  res.setHeader("Content-Disposition", `attachment; filename="powerade_${data}.pdf"`)
  doc.pipe(res)

  // Fundo azul no topo
  doc.rect(0, 0, 595, 110).fill("#002f8a")

  // Título
  doc.fontSize(24).font("Helvetica-Bold").fillColor("#ffffff")
    .text("POWERADE CHAVEIRO", 50, 35, { align: "center" })
  doc.fontSize(11).font("Helvetica").fillColor("#93c5fd")
    .text("Relatorio de Participacoes", 50, 68, { align: "center" })

  // Badge data
  const hoje = new Date().toLocaleDateString("pt-BR")
  doc.roundedRect(195, 82, 200, 18, 9).fill("#ffffff")
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#002f8a")
    .text(`Gerado em: ${hoje}`, 195, 86, { width: 200, align: "center" })

  doc.moveDown(4)

  // Total de registros
  doc.roundedRect(50, 125, 495, 36, 8).fill("#f0f4ff")
  doc.fontSize(12).font("Helvetica-Bold").fillColor("#002f8a")
    .text(`Total de registros: ${rows.length}`, 50, 136, { width: 495, align: "center" })

  doc.moveDown(2.5)

  // Cabeçalho da tabela
  const tableTop = 180
  doc.rect(50, tableTop, 495, 24).fill("#002f8a")
  doc.fontSize(10).font("Helvetica-Bold").fillColor("#ffffff")
  doc.text("ECF",      60,  tableTop + 7, { width: 70 })
  doc.text("CUPOM",   130,  tableTop + 7, { width: 110 })
  doc.text("CPF",     240,  tableTop + 7, { width: 150 })
  doc.text("DATA/HORA", 390, tableTop + 7, { width: 155 })

  // Linhas da tabela
  doc.font("Helvetica").fontSize(9).fillColor("#000000")
  rows.forEach((r, i) => {
    const y = tableTop + 24 + i * 22
    const bgColor = i % 2 === 0 ? "#f8faff" : "#ffffff"
    doc.rect(50, y, 495, 22).fill(bgColor)
    doc.rect(50, y, 495, 22).stroke("#e5e7eb")

    const cpfFmt = r.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
    doc.fillColor("#1a1a2e")
    doc.text(r.ecf,      60,  y + 6, { width: 70 })
    doc.text(r.cupom,   130,  y + 6, { width: 110 })
    doc.text(cpfFmt,    240,  y + 6, { width: 150 })
    doc.text(r.criado_em, 390, y + 6, { width: 155 })
  })

  // Rodapé
  const footerY = 780
  doc.rect(0, footerY, 595, 60).fill("#002f8a")
  doc.fontSize(9).font("Helvetica").fillColor("#93c5fd")
    .text("Promocao Powerade Chaveiro  |  Documento gerado automaticamente", 50, footerY + 22, { align: "center" })

  doc.end()
})