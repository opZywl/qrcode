const [maior, menor] = process.versions.node.split(".").map(Number)

if (maior < 22 || (maior === 22 && menor < 12)) {
  console.error(`
  ERRO  O gerador pede o Node.js 22.12 ou mais novo, e aqui tem o ${process.versions.node}.
        Atualize em https://nodejs.org e abra de novo.
`)
  process.exit(1)
}

await import("./gerador.mjs")
