# ⚡ Powerade Chaveiro

Sistema de registro da promoção Powerade — controle de participações por CPF com geração de relatório em PDF.

## 📋 Sobre o projeto

Aplicação desenvolvida para registrar participações na promoção Powerade Chaveiro no ponto de venda. Cada cliente pode participar uma única vez por CPF, informando o ECF e o número do cupom fiscal da compra.

## 🚀 Como usar

### Requisitos
- [Node.js LTS](https://nodejs.org) instalado no PC

### Iniciando
1. Clone ou baixe o repositório
2. Clique duas vezes no arquivo **`iniciar.bat`**
3. Na primeira vez, as dependências são instaladas automaticamente
4. O navegador abre sozinho em `http://localhost:5173`

> Se o Node.js não estiver instalado, o `.bat` abre a página de download automaticamente.

## 🛠️ Tecnologias

**Frontend**
- React
- Vite

**Backend**
- Node.js
- Express
- better-sqlite3
- pdfkit

## 📁 Estrutura

```
powerade/
├── iniciar.bat         ← clique aqui para iniciar
├── backend/
│   ├── server.js       ← inicia o servidor e os backups
│   ├── app.js          ← rotas da API
│   ├── banco.js        ← SQLite, repetidos e backup
│   ├── validacao.js    ← regras de CPF, ECF e cupom
│   ├── relatorio.js    ← PDF
│   ├── test/           ← testes automáticos
│   ├── package.json
│   └── promocao.db     ← banco criado automaticamente
└── frontend/
    └── src/
        ├── App.jsx        ← busca, conferência e envio dos registros
        ├── Cupom.jsx      ← formulário
        ├── Registros.jsx  ← lista, busca e PDF
        └── formatos.js    ← validação e formatação
```

## ✅ Funcionalidades

- Registro de ECF, Cupom e CPF do cliente
- Validação real de CPF pelos dígitos verificadores
- Bloqueio de CPF já registrado
- Bloqueio de ECF + Cupom duplicado
- Listagem dos registros em tempo real, com busca por CPF, cupom ou ECF
- CPF parcialmente oculto na lista, com opção de mostrar
- Destaque do registro repetido e carimbo de registrado ou recusado
- Lista atualizada sozinha a cada 15 segundos
- Aviso quando o servidor está desligado
- Exportação de relatório em PDF formatado

## 🗄️ Banco de dados

O arquivo `backend/promocao.db` é criado automaticamente na primeira execução e persiste entre sessões.

O sistema foi feito para **um único computador**: cada instalação tem seu próprio banco, e registros de outra máquina não são conferidos.

### Backup

Enquanto o sistema está aberto, ele guarda uma cópia por dia em `backend/backups/`, atualizada a cada hora. Ficam as 30 cópias mais recentes. Como elas estão no mesmo computador, copie a pasta para outro lugar de vez em quando.

Para restaurar, feche o sistema e copie o backup escolhido sobre o `promocao.db`.

## 🔒 Segurança

- O servidor só responde a páginas abertas no próprio computador
- CPF, ECF e cupom são conferidos na tela e no servidor
- O banco e os backups contêm CPFs e não devem ir para o Git

## 🧪 Testes

```bash
cd backend
npm test
```

## 📄 Licença

Projeto desenvolvido para uso interno — Shibata Supermercados.
