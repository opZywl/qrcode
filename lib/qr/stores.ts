import type { AppstorePlataforma, SpotifyTipo, ZoomTipo } from "./types"
import { toLinkUrl } from "./url"

export type MobileStore = "ios" | "android"
export type LinkService = MobileStore | "spotify" | "youtube" | ZoomTipo

const SERVICE_HOSTS: Record<LinkService, readonly string[]> = {
  ios: ["apps.apple.com", "itunes.apple.com", "testflight.apple.com", "apple.co"],
  android: ["play.google.com", "play.app.goo.gl"],
  spotify: ["spotify.com", "spotify.link"],
  youtube: ["youtube.com", "youtu.be", "youtube-nocookie.com"],
  zoom: ["zoom.us", "zoom.com", "zoomgov.com"],
  meet: ["meet.google.com", "g.co"],
  teams: ["teams.microsoft.com", "teams.live.com", "teams.microsoft.us", "teams.cloud.microsoft"],
}

export const SERVICE_NAMES: Record<LinkService, string> = {
  ios: "App Store",
  android: "Google Play",
  spotify: "Spotify",
  youtube: "YouTube",
  zoom: "Zoom",
  meet: "Google Meet",
  teams: "Microsoft Teams",
}

const APPLE_ID_RE = /^\d{5,12}$/
const ANDROID_PACKAGE_RE = /^[A-Za-z]\w*(?:\.[A-Za-z]\w*)+$/
const ANDROID_PACKAGE_MAX = 150

export function mediaService(tipo: SpotifyTipo): LinkService {
  return tipo === "youtube" ? "youtube" : "spotify"
}

export function isFromService(url: URL, service: LinkService): boolean {
  const host = url.hostname.toLowerCase()
  return SERVICE_HOSTS[service].some((known) => host === known || host.endsWith(`.${known}`))
}

export function isOtherService(raw: string, service: LinkService): boolean {
  const url = raw.trim() ? toLinkUrl(raw) : null
  return !!url && !isFromService(url, service)
}

export function isAppleAppId(value: string): boolean {
  return APPLE_ID_RE.test(value)
}

export function isAndroidPackage(value: string): boolean {
  return value.length <= ANDROID_PACKAGE_MAX && ANDROID_PACKAGE_RE.test(value)
}

export function readAppleAppId(raw: string): string | null {
  const url = toLinkUrl(raw)
  if (!url || !["apps.apple.com", "itunes.apple.com"].includes(url.hostname)) {
    return null
  }
  const id = /\/id(\d+)(?:\/|$)/.exec(url.pathname)?.[1] ?? ""
  return isAppleAppId(id) ? id : null
}

export function readAndroidPackage(raw: string): string | null {
  const url = toLinkUrl(raw)
  if (!url || url.hostname !== "play.google.com" || !/^\/store\/apps\/details\/?$/.test(url.pathname)) {
    return null
  }
  const id = url.searchParams.get("id") ?? ""
  return isAndroidPackage(id) ? id : null
}

export function buildAppPageUrl(siteUrl: string, appleId: string, androidPackage: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/app?i=${appleId}&a=${androidPackage}`
}

export function needsStore(plataforma: AppstorePlataforma, store: MobileStore): boolean {
  return plataforma === "ambos" || plataforma === store
}

export type AppPageParams = Record<string, string | string[] | undefined>

export function readAppPageParams(params: AppPageParams): Record<MobileStore, string> | null {
  const { i, a } = params
  if (typeof i !== "string" || typeof a !== "string" || !isAppleAppId(i) || !isAndroidPackage(a)) {
    return null
  }
  return {
    ios: `https://apps.apple.com/app/id${i}`,
    android: `https://play.google.com/store/apps/details?id=${a}`,
  }
}

export function storeForUserAgent(userAgent: string): MobileStore | null {
  if (/\b(iPhone|iPad|iPod)\b/.test(userAgent)) {
    return "ios"
  }
  return /\bAndroid\b/.test(userAgent) ? "android" : null
}
