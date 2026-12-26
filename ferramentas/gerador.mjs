import { spawn } from "node:child_process"
import { once } from "node:events"
import { appendFileSync, existsSync, statSync, writeFileSync } from "node:fs"
import { createServer } from "node:net"
import { join, resolve } from "node:path"
import { setTimeout as esperar } from "node:timers/promises"
import { stripVTControlCharacters, styleText } from "node:util"

const RAIZ = resolve(import.meta.dirname, "..")
const REGISTRO = join(RAIZ, "dev.log")
const NEXT = join("node_modules", "next", "dist", "bin", "next")
const PORTA_PADRAO = 3000
const PORTA_MAIOR = 65_000
const WEBHOOK_RE = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,30}\/[\w-]{20,200}$/
const MODOS = { dev: "modo de desenvolvimento", prod: "versão final", check: "checagens", telas: "testes de tela" }
const PASSOS = { dev: 4, prod: 5, check: 7, telas: 5 }
const SEM_ABRIR = { check: checar, telas: testarTelas }
const ENDERECOS = ["/", "/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/opengraph-image.png"]
const NPM = "npm"
const REGISTRO_NPM = "https://registry.npmjs.org/"

const verde = (texto) => styleText("greenBright", texto)
const amarelo = (texto) => styleText("yellowBright", texto)
const vermelho = (texto) => styleText("redBright", texto)
const forte = (texto) => styleText("bold", texto)

class Falha extends Error {
  constructor(motivo, detalhes = []) {
    super(motivo)
    this.detalhes = detalhes
  }
}

let gravando = false
let falhou = false
let encerrando = false
let passo = 0
let passos = 0
let servidor = null

function anotar(texto, gravar = appendFileSync) {
  if (!gravando) return
  try {
    gravar(REGISTRO, stripVTControlCharacters(texto))
  } catch {}
}

function diga(texto = "") {
  process.stdout.write(`${texto}\n`)
  anotar(`${texto}\n`)
}

const nota = (texto) => diga(`        ${texto}`)
const etapa = (texto) => diga(`\n  ${forte(`[${++passo}/${passos}]`)} ${texto}`)
const resultado = (cor, rotulo, texto) => diga(`\n  ${cor(rotulo.padEnd(4))}  ${texto}`)
const duracao = (inicio) => `${Math.max(1, Math.round((performance.now() - inicio) / 1000))} s`

async function falhar(erro) {
  if (falhou) return
  falhou = true
  servidor?.kill()
  const previsto = erro instanceof Falha
  if (!previsto) anotar(`${erro?.stack}\n`)
  resultado(vermelho, "ERRO", previsto ? erro.message : "O gerador parou por causa deste erro:")
  const linhas = previsto ? erro.detalhes : String(erro?.message ?? erro).split("\n").filter((linha) => linha.trim())
  for (const linha of linhas.slice(0, 30)) nota(linha)
  if (gravando) nota(`Registro completo: ${REGISTRO}`)
  if (process.stdin.isTTY && !process.env.QRCODE_NO_BROWSER) {
    process.stdout.write("\n  Aperte qualquer tecla para fechar. ")
    process.stdin.setRawMode(true).resume()
    await once(process.stdin, "data")
    diga()
  }
  process.exit(1)
}

async function executar(comando, aoVivo = false) {
  const filho = spawn(comando, { shell: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } })
  let saida = ""
  for (const fluxo of [filho.stdout, filho.stderr]) {
    fluxo.setEncoding("utf8").on("data", (texto) => {
      anotar(texto)
      saida += texto
      if (aoVivo) process.stdout.write(texto)
    })
  }
  const [codigo] = await once(filho, "close")
  return { codigo, linhas: stripVTControlCharacters(saida).split(/\r?\n/).filter((linha) => linha.trim()) }
}

const livre = (porta) =>
  new Promise((pronto) => {
    const teste = createServer()
    teste.once("error", () => pronto(0))
    teste.listen(porta, () => {
      const { port } = teste.address()
      teste.close(() => pronto(port))
    })
  })

async function ocupante(porta) {
  try {
    const resposta = await fetch(`http://localhost:${porta}/`, { signal: AbortSignal.timeout(5000) })
    if (!/<title>[^<]*QR Code ¥\$/i.test(await resposta.text())) return "outro"
    return resposta.headers.has("x-nextjs-prerender") || resposta.headers.has("x-nextjs-cache") ? "prod" : "dev"
  } catch (erro) {
    return erro.cause?.code === "ECONNREFUSED" && (await livre(porta)) ? "" : "outro"
  }
}

async function escolherPorta(modo, primeira) {
  for (let porta = primeira; porta < primeira + 10; porta++) {
    const dono = await ocupante(porta)
    if (!dono || dono === modo) return { porta, aberto: !!dono }
    nota(`A porta ${porta} está com ${dono === "outro" ? "outro programa" : `o gerador (${MODOS[dono]})`}.`)
  }
  return { porta: await livre(0), aberto: false }
}

function instalado() {
  const marca = join("node_modules", ".package-lock.json")
  if (!existsSync(NEXT) || !existsSync(marca)) return false
  return statSync(marca).mtimeMs >= statSync("package-lock.json").mtimeMs
}

async function instalar() {
  if (instalado()) return nota("Já estão em dia.")
  const inicio = performance.now()
  nota("Instalando com o npm. Na primeira vez leva um ou dois minutos.")
  let instalando = true
  const alcance = resposta(REGISTRO_NPM).then((status) => {
    if (!status && instalando) nota(amarelo("O registro do npm não respondeu. Confira a internet: o npm ainda está tentando."))
    return status
  })
  const { codigo, linhas } = await executar(`${NPM} ci --no-audit --no-fund`)
  instalando = false
  if (codigo) {
    const erros = linhas.filter((linha) => /^npm (ERR!|error)/.test(linha))
    const detalhes = (erros.length ? erros : linhas).slice(0, 8)
    if (!(await alcance)) detalhes.push("Confira a internet e abra de novo.")
    throw new Falha("O npm não conseguiu instalar as dependências.", detalhes)
  }
  nota(`Instaladas em ${duracao(inicio)}.`)
}

async function rodar(comando, motivo, aoVivo = false) {
  const inicio = performance.now()
  const { codigo, linhas } = await executar(comando, aoVivo)
  if (codigo) throw new Falha(motivo, aoVivo ? [] : linhas.slice(-25))
  nota(`Certo em ${duracao(inicio)}.`)
}

async function situacaoDoWebhook(modo) {
  const { default: env } = await import("@next/env")
  const endereco = env.loadEnvConfig(RAIZ, modo === "dev", { info() {}, error() {} }).combinedEnv.DISCORD_WEBHOOK_URL?.trim()
  env.resetEnv()
  if (!endereco) return "Sem DISCORD_WEBHOOK_URL: nada é enviado ao Discord."
  return WEBHOOK_RE.test(endereco)
    ? "DISCORD_WEBHOOK_URL definida: cada código gerado envia um resumo ao Discord."
    : amarelo("A DISCORD_WEBHOOK_URL não é o endereço de um webhook do Discord: nada será enviado.")
}

async function resposta(endereco, opcoes = {}) {
  try {
    const { status } = await fetch(endereco, { signal: AbortSignal.timeout(60_000), ...opcoes })
    return status
  } catch {
    return 0
  }
}

async function subir(modo, porta) {
  servidor = spawn(process.execPath, [NEXT, modo === "prod" ? "start" : "dev", "-p", String(porta)], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  })
  const saida = []
  for (const fluxo of [servidor.stdout, servidor.stderr]) {
    fluxo.setEncoding("utf8").on("data", (texto) => {
      anotar(texto)
      saida.push(texto)
      if (servidor.pronto) process.stdout.write(texto)
    })
  }
  servidor.once("exit", (codigo) => {
    if (!encerrando && !falhou) {
      void falhar(new Falha(`O servidor parou (código ${codigo}).`, stripVTControlCharacters(saida.join("")).split(/\r?\n/).filter(Boolean).slice(-12)))
    }
  })
  const inicio = performance.now()
  while (performance.now() - inicio < 150_000) {
    if ((await resposta(`http://localhost:${porta}/robots.txt`)) === 200) return nota(`No ar em ${duracao(inicio)}.`)
    await esperar(500)
  }
  throw new Falha("O servidor não respondeu em 150 segundos.", stripVTControlCharacters(saida.join("")).split(/\r?\n/).filter(Boolean).slice(-12))
}

async function conferir(endereco) {
  const status = await Promise.all(ENDERECOS.map((rota) => resposta(`${endereco}${rota}`)))
  const evento = await resposta(`${endereco}/api/qr-events`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: endereco, "Sec-Fetch-Site": "same-origin" },
    body: "{}",
  })
  const linhas = [
    ...ENDERECOS.map((rota, indice) => ({ certo: status[indice] === 200, status: status[indice], texto: `${endereco}${rota}` })),
    { certo: evento === 400, status: evento, texto: `${endereco}/api/qr-events (recusa pedido vazio, como deve)` },
  ]
  for (const linha of linhas) nota(`${(linha.certo ? verde : vermelho)(String(linha.status || "---"))}  ${linha.texto}`)
  if (linhas.some((linha) => !linha.certo)) throw new Falha("Algum endereço não respondeu como deveria.")
}

function abrirChrome(endereco) {
  if (process.env.QRCODE_NO_BROWSER) return nota("Navegador não aberto, porque QRCODE_NO_BROWSER está definida.")
  const avisar = (motivo) => nota(amarelo(`${motivo}Abra ${endereco} no seu navegador.`))
  if (process.platform !== "win32") return avisar("")
  const chrome = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .map((pasta) => join(pasta, "Google", "Chrome", "Application", "chrome.exe"))
    .find((caminho) => existsSync(caminho))
  if (!chrome) return avisar("Google Chrome não encontrado. ")
  spawn(chrome, [endereco], { detached: true, stdio: "ignore" }).on("error", () => avisar("O Google Chrome não abriu. ")).unref()
}

const ajuda = () =>
  diga(`
  ${forte("Gerador QR Code ¥$")}: como usar o dev.cmd

  dev.cmd            sobe o site em modo de desenvolvimento, com recarga ao salvar
  dev.cmd prod       compila e serve a versão final
  dev.cmd check      confere tipos, lint, testes, build e npm audit, sem abrir nada
  dev.cmd telas      testa as telas no Chromium, no Firefox e no Safari
  dev.cmd dev 4000   usa outra porta (vale para prod também)
  dev.cmd ajuda      mostra esta explicação

  A porta é a 3000. Se ela estiver ocupada, o dev.cmd usa a próxima livre.
  DISCORD_WEBHOOK_URL no .env.local é opcional: sem ela, nenhum aviso é enviado.
  Com QRCODE_NO_BROWSER=1, o site sobe sem abrir o Chrome.
`)

async function checar() {
  etapa("Conferindo as dependências")
  await instalar()
  etapa("Tipos")
  await rodar(`${NPM} run typecheck`, "O TypeScript achou erros.")
  etapa("Lint")
  await rodar(`${NPM} run lint`, "O ESLint achou erros.")
  etapa("Testes")
  await rodar(`${NPM} test`, "Há teste falhando.")
  etapa("Build")
  await rodar(`${NPM} run build`, "O build falhou.")
  etapa("Pacotes com falha de segurança conhecida")
  await rodar(`${NPM} audit --omit=dev`, "O npm audit achou pacotes com falha conhecida.")
  if ((await executar(`${NPM} audit`)).codigo) {
    nota(amarelo("Há falha conhecida em pacote usado só no desenvolvimento. O GitHub recusa pull request que traz um pacote assim. Para ver: npm audit"))
  }
  resultado(verde, "OK", "Tudo certo. Pode enviar.")
}

async function testarTelas() {
  etapa("Conferindo as dependências")
  await instalar()
  etapa("Navegadores de teste")
  nota("Na primeira vez, o download passa de 250 MB. Depois, usa os mesmos.")
  await rodar("npx --no-install playwright install --only-shell chromium firefox webkit", "Os navegadores de teste não baixaram.")
  etapa("Compilando a versão final")
  await rodar(`${NPM} run build`, "O build falhou.")
  etapa("Testando no computador e no celular")
  await rodar("npx --no-install playwright test", "Há tela com problema. As imagens estão na pasta test-results.", true)
  resultado(verde, "OK", "Todas as telas passaram.")
}

async function principal() {
  const pedido = (process.argv[2] ?? "dev").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  if (["ajuda", "help", "/?", "-h", "--help"].includes(pedido)) return ajuda()
  if (!Object.hasOwn(MODOS, pedido)) throw new Falha(`Não conheço a opção "${process.argv[2]}". Para ver as opções: dev.cmd ajuda`)
  const pedida = process.argv[3] === undefined ? PORTA_PADRAO : Number(process.argv[3])
  if (!Number.isInteger(pedida) || pedida < 1 || pedida > PORTA_MAIOR) throw new Falha(`"${process.argv[3]}" não é uma porta. Exemplo: dev.cmd dev 4000`)
  if (process.platform === "win32" && RAIZ.includes("&") && pedido !== "dev") {
    throw new Falha("No Windows, o npm se perde em pasta com & no caminho.", [`O projeto está em ${RAIZ}`, "Tire o & do nome da pasta, ou mude o projeto de lugar, e rode de novo."])
  }
  passos = PASSOS[pedido]
  process.chdir(RAIZ)

  diga(`\n  ${forte("Gerador QR Code ¥$")} (${MODOS[pedido]})`)
  const semAbrir = SEM_ABRIR[pedido]
  etapa(semAbrir ? "Conferindo o Node.js" : "Conferindo o Node.js e a porta")
  const { porta, aberto } = semAbrir ? { porta: 0, aberto: false } : await escolherPorta(pedido, pedida)
  const endereco = `http://localhost:${porta}`
  if (aberto) {
    resultado(verde, "OK", `O gerador já estava aberto em ${forte(endereco)}`)
    if (pedido === "prod") nota(amarelo("É a versão compilada antes. Para ver mudanças novas, feche a outra janela e rode de novo."))
    nota(`Se for de outra cópia do projeto, escolha outra porta: dev.cmd ${pedido} ${porta > PORTA_MAIOR - 1000 ? porta - 1000 : porta + 1000}`)
    nota("Para parar, feche a janela em que ele foi iniciado.")
    abrirChrome(endereco)
    return esperar(process.stdout.isTTY ? 5000 : 0)
  }
  nota(`Node.js ${process.versions.node}${porta ? `, porta ${porta}` : ""}.`)

  gravando = true
  anotar(`Gerador QR Code, ${MODOS[pedido]}, ${new Date().toLocaleString("pt-BR")}, Node.js ${process.versions.node}\n`, writeFileSync)
  if (semAbrir) return semAbrir()

  etapa("Conferindo as dependências")
  await instalar()
  if (pedido === "prod") {
    etapa("Compilando a versão final")
    await rodar(`${NPM} run build`, "O build falhou.")
  }
  etapa("Subindo o site")
  nota(await situacaoDoWebhook(pedido))
  await subir(pedido, porta)
  etapa("Conferindo os endereços")
  await conferir(endereco)

  process.title = `Gerador QR Code em ${endereco} (feche para parar)`
  resultado(verde, "OK", `No ar em ${forte(endereco)} (${MODOS[pedido]})`)
  if (pedido === "dev") nota("O que você salvar aparece na página na hora.")
  nota("Para parar, feche esta janela ou aperte Ctrl+C.")
  abrirChrome(endereco)
  diga()
  servidor.pronto = true
}

const titulo = process.title
function encerrar() {
  encerrando = true
  servidor?.kill()
}
process.on("exit", () => {
  encerrar()
  process.title = titulo
})
for (const sinal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(sinal, () => {
    encerrar()
    resultado(verde, "OK", "Gerador encerrado.")
    process.exit(0)
  })
}
process.on("uncaughtException", falhar)
process.on("unhandledRejection", falhar)

await principal().catch(falhar)
