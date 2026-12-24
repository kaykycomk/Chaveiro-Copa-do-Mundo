const PDFDocument = require("pdfkit")
const { formatarCPF } = require("./validacao")

const AZUL = "#002f8a"
const AZUL_CLARO = "#c7d8ff"
const LARGURA = 595
const ESQUERDA = 50
const LARGURA_TABELA = 495
const ALTURA_LINHA = 22
const FIM_DA_TABELA = 780
const COLUNAS = [
  { titulo: "ECF", x: 60, largura: 70, valor: r => r.ecf },
  { titulo: "CUPOM", x: 130, largura: 105, valor: r => r.cupom },
  { titulo: "CPF", x: 240, largura: 145, valor: r => formatarCPF(r.cpf) },
  { titulo: "DATA/HORA", x: 390, largura: 150, valor: r => r.criado_em },
]

function escreverLinha(doc, y, textos) {
  COLUNAS.forEach((coluna, i) => {
    doc.text(String(textos[i]), coluna.x, y + 7, { width: coluna.largura, height: 12, ellipsis: true })
  })
}

function cabecalhoDaTabela(doc, y) {
  doc.rect(ESQUERDA, y, LARGURA_TABELA, 24).fill(AZUL)
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#ffffff")
  escreverLinha(doc, y, COLUNAS.map(c => c.titulo))
  return y + 24
}

function capa(doc, total) {
  doc.rect(0, 0, LARGURA, 110).fill(AZUL)
  doc.font("Helvetica-Bold").fontSize(24).fillColor("#ffffff")
    .text("POWERADE CHAVEIRO", ESQUERDA, 30, { width: LARGURA_TABELA, align: "center" })
  doc.font("Helvetica").fontSize(11).fillColor(AZUL_CLARO)
    .text("Relatório de participações", ESQUERDA, 60, { width: LARGURA_TABELA, align: "center" })
    .text(`Gerado em ${new Date().toLocaleString("pt-BR")}`, ESQUERDA, 78, { width: LARGURA_TABELA, align: "center" })

  doc.roundedRect(ESQUERDA, 125, LARGURA_TABELA, 36, 8).fill("#f0f4ff")
  doc.font("Helvetica-Bold").fontSize(12).fillColor(AZUL)
    .text(`Total de registros: ${total}`, ESQUERDA, 138, { width: LARGURA_TABELA, align: "center" })
}

function gerarRelatorio(registros, saida) {
  // Sem margens: o PDFKit cria páginas sozinho quando um texto passa da margem de baixo
  const doc = new PDFDocument({ size: "A4", margin: 0, bufferPages: true, info: { Title: "Relatório de participações" } })
  doc.pipe(saida)

  capa(doc, registros.length)
  let y = cabecalhoDaTabela(doc, 180)

  registros.forEach((registro, i) => {
    if (y + ALTURA_LINHA > FIM_DA_TABELA) {
      doc.addPage()
      y = cabecalhoDaTabela(doc, 40)
    }
    doc.rect(ESQUERDA, y, LARGURA_TABELA, ALTURA_LINHA).fillAndStroke(i % 2 ? "#ffffff" : "#f8faff", "#e5e7eb")
    doc.font("Helvetica").fontSize(9).fillColor("#1a1a2e")
    escreverLinha(doc, y, COLUNAS.map(c => c.valor(registro)))
    y += ALTURA_LINHA
  })

  const { count } = doc.bufferedPageRange()
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i)
    doc.rect(0, 798, LARGURA, 44).fill(AZUL)
    doc.font("Helvetica").fontSize(9).fillColor(AZUL_CLARO)
      .text(`Promoção Powerade Chaveiro  |  Página ${i + 1} de ${count}`, ESQUERDA, 815, { width: LARGURA_TABELA, align: "center" })
  }
  doc.end()
}

module.exports = { gerarRelatorio }
