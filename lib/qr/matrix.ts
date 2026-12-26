import { encode } from "uqr"
import { fitsInQr } from "./payload"
import { ERROR_LEVELS, type NivelCorrecaoErro } from "./types"

export type QrMatrix = readonly (readonly boolean[])[]

export function encodeMatrix(value: string, level: NivelCorrecaoErro): QrMatrix | null {
  if (!value) {
    return null
  }
  try {
    return encode(value, { ecc: level, boostEcc: true, border: 0 }).data
  } catch {
    return null
  }
}

export function strongestLevel(value: string): NivelCorrecaoErro | null {
  return [...ERROR_LEVELS].reverse().find((level) => fitsInQr(value, level)) ?? null
}

export function usableLevel(value: string, chosen: NivelCorrecaoErro): NivelCorrecaoErro {
  return fitsInQr(value, chosen) ? chosen : (strongestLevel(value) ?? chosen)
}

export function levelForLogo(value: string, chosen: NivelCorrecaoErro): NivelCorrecaoErro {
  return strongestLevel(value) ?? chosen
}
