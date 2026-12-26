import { spawn } from "node:child_process"
import { once } from "node:events"
import { appendFile, mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { setTimeout as wait } from "node:timers/promises"

const LIGHTHOUSE = "lighthouse@13.9.1"
const PORT = 4490
const RUNS = 3
const site = process.env.SITE ?? `http://localhost:${PORT}`
const start = new URL("/robots.txt", site).href
const CATEGORIES = { performance: "Performance", accessibility: "Accessibility", "best-practices": "Best practices", seo: "SEO" }
const PROFILES = [
  { name: "Phone", flags: "", performance: 85 },
  { name: "Desktop", flags: "--preset=desktop", performance: 95 },
]

const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]

async function measure(flags, output, attempts = 2) {
  const command = `npx --yes ${LIGHTHOUSE} "${site}" --blank-page=${start} ${flags} --quiet --output=json --output-path=${output} --chrome-flags=--headless=new`
  const [code] = await once(spawn(command, { cwd: folder, stdio: "inherit", shell: true }), "close")
  if (code && attempts > 1) {
    return measure(flags, output, attempts - 1)
  }
  if (code) {
    throw new Error(`Lighthouse stopped with code ${code}`)
  }
  return JSON.parse(await readFile(join(folder, output), "utf8"))
}

async function serve() {
  const server = spawn(process.execPath, [join("node_modules", "next", "dist", "bin", "next"), "start", "-p", String(PORT)], { stdio: "ignore" })
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await fetch(site).then((answer) => answer.ok, () => false)) {
      return server
    }
    await wait(500)
  }
  server.kill()
  throw new Error("The site did not answer. Run npm run build first.")
}

const folder = await mkdtemp(join(tmpdir(), "lighthouse-"))
const server = process.env.SITE ? null : await serve()
const rows = []
let failed = false

try {
  for (const { name, flags, performance } of PROFILES) {
    const reports = []
    for (let run = 0; run < RUNS; run++) {
      reports.push(await measure(flags, `${name}-${run}.json`))
    }
    const scores = Object.keys(CATEGORIES).map((id) => {
      const score = Math.round(median(reports.map(({ categories }) => categories[id].score)) * 100)
      const passed = score >= (id === "performance" ? performance : 100)
      failed ||= !passed
      return `${passed ? "✅" : "❌"} ${score}`
    })
    const paint = Math.round(median(reports.map(({ audits }) => audits["largest-contentful-paint"].numericValue)))
    const blocked = Math.round(median(reports.map(({ audits }) => audits["total-blocking-time"].numericValue)))
    rows.push(`| ${name} | ${scores.join(" | ")} | ${paint} ms | ${blocked} ms |`)
  }
} finally {
  server?.kill()
  await rm(folder, { recursive: true, force: true })
}

const titles = [...Object.values(CATEGORIES), "Largest paint", "Blocking time"]
const table = [`| | ${titles.join(" | ")} |`, `|---|${titles.map(() => "---").join("|")}|`, ...rows, ""].join("\n")
console.log(table)
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `## Lighthouse\n\n${table}\nMedian of ${RUNS} runs.\n`)
}
process.exitCode = failed ? 1 : 0
