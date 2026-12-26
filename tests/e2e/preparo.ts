import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"
import { qrPixels } from "../../lib/qr/test-pixels"

const FOLDER = path.resolve(import.meta.dirname, "../../node_modules/.cache/qrcode-e2e")

export const CAMERA_FILE = path.join(FOLDER, "camera.mjpeg")
export const CAMERA_TEXT = "https://lucas-lima.xyz/camera"

export async function qrPng(text: string, side = 420): Promise<Buffer> {
  const { data, width, height } = qrPixels(text)
  return sharp(Buffer.from(data.buffer), { raw: { width, height, channels: 4 } })
    .resize(side, side, { kernel: "nearest" })
    .png()
    .toBuffer()
}

export default async function preparo() {
  await mkdir(FOLDER, { recursive: true })
  const frame = await sharp({ create: { width: 1280, height: 720, channels: 3, background: "#6b7280" } })
    .composite([{ input: await qrPng(CAMERA_TEXT), gravity: "center" }])
    .jpeg({ quality: 88 })
    .toBuffer()
  await writeFile(CAMERA_FILE, Buffer.concat(Array.from({ length: 12 }, () => frame)))
}
