// Usado pelo iniciar.bat: sai com 0 se a porta já estiver em uso e 1 se estiver livre
const conexao = require("node:net").connect(Number(process.argv[2]), "localhost")
conexao.setTimeout(1500, () => process.exit(1))
conexao.on("connect", () => process.exit(0))
conexao.on("error", () => process.exit(1))
