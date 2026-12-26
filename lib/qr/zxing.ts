import { prepareZXingModule, readBarcodes, type ReaderOptions } from "zxing-wasm/reader"
import { flattenOn, hasTransparency, type PixelImage } from "./scan"
import { decodeBytes, type ScanRead } from "./scan-text"

const OPTIONS: ReaderOptions = {
  formats: ["QRCode"],
  maxNumberOfSymbols: 1,
  textMode: "Plain",
  characterSet: "UTF8",
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
}

export async function loadZxing(source: { url: string } | { binary: ArrayBuffer }): Promise<void> {
  await prepareZXingModule({
    overrides: "url" in source ? { locateFile: () => source.url } : { wasmBinary: source.binary },
    fireImmediately: true,
  })
}

async function readOpaque({ width, height }: PixelImage, data: Uint8ClampedArray, tryDenoise: boolean): Promise<ScanRead | null> {
  const [found] = await readBarcodes({ data, width, height } as ImageData, { ...OPTIONS, tryDenoise })
  if (!found || found.bytes.length === 0) {
    return null
  }
  return found.text.includes("\ufffd")
    ? { ...decodeBytes(found.bytes), bytes: found.bytes.length }
    : { text: found.text, legible: true, bytes: found.bytes.length }
}

export async function readWithZxing(pixels: PixelImage, tryDenoise = false): Promise<ScanRead | null> {
  if (!hasTransparency(pixels.data)) {
    return readOpaque(pixels, pixels.data, tryDenoise)
  }
  return (
    (await readOpaque(pixels, flattenOn(pixels.data, 255), tryDenoise)) ?? (await readOpaque(pixels, flattenOn(pixels.data, 0), tryDenoise))
  )
}
