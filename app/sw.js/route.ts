import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { pageFiles } from "@/lib/offline-files"

const PUBLIC_FILES = ["/manifest.webmanifest", "/favicon.svg", "/icon-192.png"]

export const dynamic = "force-static"

async function offlineCopy(): Promise<string> {
  const [names, code] = await Promise.all([
    readdir(path.join(process.cwd(), ".next", "static"), { recursive: true }),
    readFile(path.join(process.cwd(), "workers", "offline.js"), "utf8"),
  ])
  const files = [...pageFiles(names), ...PUBLIC_FILES]
  return `const VERSION = ${JSON.stringify(Date.now().toString(36))}\nconst FILES = ${JSON.stringify(files)}\n${code}`
}

export async function GET() {
  const developing = process.env.NODE_ENV === "development"
  const code = await (developing ? readFile(path.join(process.cwd(), "workers", "offline-dev.js"), "utf8") : offlineCopy())
  return new Response(code, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  })
}
