import { prepareZXingModule, readBarcodes, type ReaderOptions } from "zxing-wasm/reader"
import { flattenOn, hasTransparency, type PixelImage } from "./scan"
import { decodeUtf8, isLegible, type ScanRead } from "./scan-text"

const OPTIONS: ReaderOptions = {
  formats: ["QRCode"],
  maxNumberOfSymbols: 1,
  textMode: "Plain",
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
  const find = async (characterSet: ReaderOptions["characterSet"]) => {
    const [found] = await readBarcodes({ data, width, height } as ImageData, { ...OPTIONS, characterSet, tryDenoise })
    return found
  }
  const found = await find("UTF8")
  const bytes = found?.bytes.length
  if (!bytes) {
    return null
  }
  const utf8 = found.text.includes("\ufffd") ? decodeUtf8(found.bytes) : found.text
  if (utf8 !== null) {
    return { text: utf8, legible: true, bytes }
  }
  const { text } = (await find("Cp1252")) ?? found
  return { text, legible: isLegible(text), bytes }
}

export async function readWithZxing(pixels: PixelImage, tryDenoise = false): Promise<ScanRead | null> {
  if (!hasTransparency(pixels.data)) {
    return readOpaque(pixels, pixels.data, tryDenoise)
  }
  return (
    (await readOpaque(pixels, flattenOn(pixels.data, 255), tryDenoise)) ?? (await readOpaque(pixels, flattenOn(pixels.data, 0), tryDenoise))
  )
}
