import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = path.resolve(import.meta.dirname, "..")
const IGNORED = new Set(["node_modules", "coverage", "playwright-report", "test-results"])
const PAIRS = [
  ["README.md", "README.pt-BR.md"],
  ["CONTRIBUTING.md", "docs/pt-BR/CONTRIBUTING.md"],
  ["CODE_OF_CONDUCT.md", "docs/pt-BR/CODE_OF_CONDUCT.md"],
  ["SECURITY.md", "docs/pt-BR/SECURITY.md"],
]

function markdownFiles(folder = ROOT): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name)
    if (entry.isDirectory()) {
      return IGNORED.has(entry.name) || (entry.name.startsWith(".") && entry.name !== ".github") ? [] : markdownFiles(full)
    }
    return entry.name.endsWith(".md") ? [full] : []
  })
}

const read = (file: string) => readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "")
const headings = (text: string) => [...text.matchAll(/^(#{1,6}) (.+)$/gm)].map(([, level, title]) => ({ level: level.length, title }))

function anchor(title: string): string {
  return title
    .replace(/<[^>]+>|[`*]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M} _-]/gu, "")
    .replaceAll(" ", "-")
}

function links(text: string): string[] {
  return [...text.matchAll(/\]\(([^)\s]+)\)|(?:src|srcset|href)="([^"]+)"/g)].map(([, markdown, html]) => markdown ?? html)
}

function brokenLinks(file: string): string[] {
  return links(read(file)).filter((link) => {
    if (/^(?:https?:|mailto:)/.test(link)) {
      return false
    }
    const [target, hash] = decodeURIComponent(link).split("#")
    const full = target ? path.resolve(path.dirname(file), target) : file
    if (!existsSync(full)) {
      return true
    }
    return !!hash && full.endsWith(".md") && !headings(read(full)).some(({ title }) => anchor(title) === hash)
  })
}

describe("documentos", () => {
  it.each(markdownFiles().map((file) => [path.relative(ROOT, file), file]))("%s não tem link quebrado", (_, file) => {
    expect(brokenLinks(file)).toEqual([])
  })

  it.each(PAIRS)("%s e %s têm as mesmas seções", (english, portuguese) => {
    const outline = (file: string) => headings(read(path.join(ROOT, file))).map(({ level }) => level)
    expect(outline(portuguese)).toEqual(outline(english))
  })
})
