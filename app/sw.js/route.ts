import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

const PUBLIC_FILES = ["/manifest.webmanifest", "/favicon.svg", "/icon-192.png"]
const PAGE_FILE = /^(?:chunks|media)\/.+\.(?:js|css|woff2|wasm)$/

export const dynamic = "force-static"

async function staticFiles(): Promise<string[]> {
  const names = await readdir(path.join(process.cwd(), ".next", "static"), { recursive: true })
  return names
    .map((name) => name.split(path.sep).join("/"))
    .filter((name) => PAGE_FILE.test(name))
    .map((name) => `/_next/static/${name}`)
    .sort()
}

async function offlineCopy(): Promise<string> {
  const [files, code] = await Promise.all([staticFiles(), readFile(path.join(process.cwd(), "workers", "offline.js"), "utf8")])
  return `const VERSION = ${JSON.stringify(Date.now().toString(36))}\nconst FILES = ${JSON.stringify([...files, ...PUBLIC_FILES])}\n${code}`
}

export async function GET() {
  const developing = process.env.NODE_ENV === "development"
  const code = await (developing ? readFile(path.join(process.cwd(), "workers", "offline-dev.js"), "utf8") : offlineCopy())
  return new Response(code, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  })
}
