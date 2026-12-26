import { portableImage } from "./image"
import { sceneToSvg, type QrScene } from "./scene"
import type { TipoConteudoQR } from "./types"

export type ExportFormat = "png" | "svg"

const FILE_WORDS: Record<TipoConteudoQR, string> = {
  url: "link",
  wifi: "wifi",
  whatsapp: "whatsapp",
  whatsappGroup: "grupo-whatsapp",
  phone: "telefone",
  vcard: "contato",
  vevent: "evento",
  email: "email",
  sms: "sms",
  geo: "localizacao",
  pix: "pix",
  appstore: "app",
  spotify: "musica",
  zoom: "videochamada",
  menu: "menu",
  cupom: "cupom",
}

export function exportFileName(tipo: TipoConteudoQR, format: ExportFormat, date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0")
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const time = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
  return `qrcode-${FILE_WORDS[tipo]}_${day}_${time}.${format}`
}

export async function sceneToSvgFile(scene: QrScene, title: string): Promise<Blob> {
  const nodes = await Promise.all(scene.nodes.map(async (node) => (node.kind === "image" ? { ...node, href: await portableImage(node.href) } : node)))
  return new Blob([sceneToSvg({ ...scene, nodes }, title)], { type: "image/svg+xml;charset=utf-8" })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function canCopyImage(): boolean {
  return typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function"
}

export async function copyPng(png: Promise<Blob>): Promise<void> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })])
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotAllowedError") {
      throw error
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": await png })])
  }
}
