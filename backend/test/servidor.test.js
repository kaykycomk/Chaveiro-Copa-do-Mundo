const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const http = require("node:http")
const os = require("node:os")
const path = require("node:path")
const { PassThrough } = require("node:stream")
const Database = require("better-sqlite3")
const { abrirBanco, fazerBackup } = require("../banco")
const { criarApp } = require("../app")
const { gerarRelatorio } = require("../relatorio")

// CPFs fictícios, usados só em testes
const CPF_A = "11144477735"
const CPF_B = "52998224725"

async function iniciar(t) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "chaveiro-"))
  const arquivo = path.join(pasta, "teste.db")
  const banco = abrirBanco(arquivo)
  const servidor = criarApp(banco).listen(0, "127.0.0.1")
  await new Promise(pronto => servidor.once("listening", pronto))
  t.after(() => {
    servidor.close()
    servidor.closeAllConnections()
    banco.fechar()
    fs.rmSync(pasta, { recursive: true, force: true })
  })
  const { port } = servidor.address()
  const url = `http://127.0.0.1:${port}`
  const enviar = async (corpo, headers = {}) => {
    const r = await fetch(`${url}/registros`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
    })
    return { status: r.status, ...(await r.json()) }
  }
  return { arquivo, banco, enviar, pasta, port, url }
}

test("salva CPF só com números e completa os zeros", async t => {
  const { banco, enviar } = await iniciar(t)
  assert.equal((await enviar({ ecf: "1", cupom: "118", cpf: "111.444.777-35" })).status, 201)
  const [r] = banco.listar()
  assert.deepEqual([r.ecf, r.cupom, r.cpf], ["001", "000118", CPF_A])
})

test("recusa CPF e cupom repetidos em qualquer formato", async t => {
  const { enviar } = await iniciar(t)
  await enviar({ ecf: "001", cupom: "000118", cpf: CPF_A })
  const cpf = await enviar({ ecf: "2", cupom: "5", cpf: "111.444.777-35" })
  assert.deepEqual([cpf.status, cpf.campo], [409, "cpf"])
  const cupom = await enviar({ ecf: "1", cupom: "118", cpf: CPF_B })
  assert.deepEqual([cupom.status, cupom.campo], [409, "cupom"])
})

test("reconhece repetidos salvos no formato antigo", async t => {
  const { arquivo, enviar } = await iniciar(t)
  const antigo = new Database(arquivo)
  antigo.prepare("INSERT INTO registros (ecf, cupom, cpf, criado_em) VALUES ('1', '118', '111.444.777-35', 'x')").run()
  antigo.close()
  assert.equal((await enviar({ ecf: "9", cupom: "9", cpf: CPF_A })).campo, "cpf")
  assert.equal((await enviar({ ecf: "001", cupom: "000118", cpf: CPF_B })).campo, "cupom")
})

test("recusa dados inválidos com mensagem própria", async t => {
  const { banco, enviar } = await iniciar(t)
  const bom = { ecf: "1", cupom: "1", cpf: CPF_A }
  for (const [mudanca, campo] of [
    [{ cpf: "123" }, "cpf"], [{ cpf: "11111111111" }, "cpf"], [{ cpf: undefined }, "cpf"], [{ cpf: { a: 1 } }, "cpf"],
    [{ ecf: "" }, "ecf"], [{ ecf: "abc" }, "ecf"], [{ cupom: "x!" }, "cupom"], [{ cupom: 5 }, "cupom"],
  ]) {
    const r = await enviar({ ...bom, ...mudanca })
    assert.deepEqual([r.status, r.campo], [400, campo], JSON.stringify(mudanca))
  }
  assert.equal((await enviar("{quebrado")).status, 400)
  assert.equal((await enviar("null")).status, 400)
  assert.equal(banco.listar().length, 0)
})

test("envios simultâneos do mesmo registro salvam só um", async t => {
  const { banco, enviar } = await iniciar(t)
  const r = await Promise.all(Array.from({ length: 20 }, () => enviar({ ecf: "1", cupom: "1", cpf: CPF_A })))
  assert.equal(r.filter(x => x.status === 201).length, 1)
  assert.equal(banco.listar().length, 1)
})

test("bloqueia outros sites e outros endereços", async t => {
  const { port, url } = await iniciar(t)
  const outroSite = await fetch(`${url}/registros`, { headers: { Origin: "https://site-qualquer.com" } })
  assert.equal(outroSite.status, 403)
  const local = await fetch(`${url}/registros`, { headers: { Origin: "http://localhost:5173" } })
  assert.equal(local.headers.get("access-control-allow-origin"), "http://localhost:5173")
  const outroHost = await new Promise(ok => http.get({ port, host: "127.0.0.1", path: "/registros", headers: { Host: "malicioso.com" } }, r => { r.resume(); ok(r.statusCode) }))
  assert.equal(outroHost, 403)
})

test("PDF cresce uma página de cada vez", async () => {
  for (const [total, paginas] of [[0, 1], [25, 1], [26, 1], [27, 2], [100, 4], [1000, 32]]) {
    const registros = Array.from({ length: total }, (_, i) => ({ ecf: "001", cupom: String(i), cpf: CPF_A, criado_em: "23/12/2026, 10:00:00" }))
    const saida = new PassThrough()
    const partes = []
    saida.on("data", p => partes.push(p))
    const fim = new Promise(ok => saida.on("end", ok))
    gerarRelatorio(registros, saida)
    await fim
    const encontradas = Buffer.concat(partes).toString("latin1").match(/\/Type \/Page\b(?!s)/g).length
    assert.equal(encontradas, paginas, `${total} registros`)
  }
})

test("backup copia os dados e guarda só os 30 dias mais recentes", async t => {
  const { banco, enviar, pasta } = await iniciar(t)
  const backups = path.join(pasta, "backups")
  assert.equal(await fazerBackup(banco, backups), null)
  await enviar({ ecf: "1", cupom: "1", cpf: CPF_A })
  fs.mkdirSync(backups)
  for (let i = 1; i <= 31; i++) fs.writeFileSync(path.join(backups, `promocao-2020-01-${String(i).padStart(2, "0")}.db`), "")
  fs.writeFileSync(path.join(backups, "minha-copia.db"), "")
  const copia = new Database(await fazerBackup(banco, backups), { readonly: true })
  assert.equal(copia.prepare("SELECT count(*) AS n FROM registros").get().n, 1)
  copia.close()
  const nomes = fs.readdirSync(backups)
  assert.equal(nomes.filter(n => n.startsWith("promocao-")).length, 30)
  assert.ok(nomes.includes("minha-copia.db"))
})
