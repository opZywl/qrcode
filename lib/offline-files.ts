const PAGE_FILE = /(?:^|\/)(?:chunks|media)\/.+\.(?:js|css|woff2|wasm)$/

export function pageFiles(names: readonly string[]): string[] {
  const files = names
    .map((name) => name.replaceAll("\\", "/"))
    .filter((name) => PAGE_FILE.test(name))
    .map((name) => `/_next/static/${name}`)
    .sort()
  if (files.length === 0) {
    throw new Error("No page files in .next/static, so the offline copy would never install.")
  }
  return files
}
