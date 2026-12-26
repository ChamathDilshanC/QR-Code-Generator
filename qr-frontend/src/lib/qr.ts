import QRCode from "qrcode"

export type ErrorLevel = "L" | "M" | "Q" | "H"

export interface QrLogo {
  /** Inline SVG markup, drawn in white on a colored disc. */
  svg: string
  color: string
}

export interface QrSpec {
  data: string
  dark: string
  light: string
  size: number
  level: ErrorLevel
  logo?: QrLogo
}

export interface PreparedQr {
  spec: QrSpec
  count: number
  modules: ArrayLike<number | boolean>
  logo?: HTMLImageElement
}

/** Quiet zone around the code, in modules. */
const MARGIN = 2

function loadSvg(svg: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("The logo could not be loaded"))
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

export async function prepareQr(spec: QrSpec): Promise<PreparedQr> {
  const { modules } = QRCode.create(spec.data, {
    errorCorrectionLevel: spec.level,
  })
  return {
    spec,
    count: modules.size,
    modules: modules.data,
    logo: spec.logo && (await loadSvg(spec.logo.svg)),
  }
}

const easeOutBack = (p: number) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2

/** Draws the code; progress below 1 draws a frame of the build-up from the centre. */
export function drawQr(
  canvas: HTMLCanvasElement,
  { spec, count, modules, logo }: PreparedQr,
  progress = 1
) {
  const { size, dark, light } = spec
  // Compare both sides: a new canvas is 300 by 150, not square.
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = canvas.height = size
  }
  // Drawn on the CPU: the code is small, gets read back for the PNG, and must
  // not wait for the GPU while the 3D robot is loading.
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.fillStyle = light
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = dark

  const unit = size / (count + MARGIN * 2)
  // Shared rounded edges keep neighbouring modules free of hairline gaps.
  const edge = (index: number) => Math.round((index + MARGIN) * unit)
  const middle = (count - 1) / 2
  const reach = Math.hypot(middle, middle)

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!modules[row * count + col]) continue
      const x = edge(col)
      const y = edge(row)
      const w = edge(col + 1) - x
      const h = edge(row + 1) - y
      if (progress >= 1) {
        ctx.fillRect(x, y, w, h)
        continue
      }
      const distance = Math.hypot(row - middle, col - middle) / reach
      const jitter = ((row * 73 + col * 151) % 97) / 97
      const local = (progress - distance * 0.55 - jitter * 0.15) / 0.3
      if (local <= 0) continue
      const scale = local >= 1 ? 1 : easeOutBack(local)
      ctx.fillRect(
        x + (w * (1 - scale)) / 2,
        y + (h * (1 - scale)) / 2,
        w * scale,
        h * scale
      )
    }
  }

  if (!logo || !spec.logo) return
  const pop = progress >= 1 ? 1 : easeOutBack(Math.max((progress - 0.7) / 0.3, 0))
  if (pop <= 0) return
  const disc = size * 0.15 * pop
  const icon = disc * 0.6
  const circle = (radius: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  circle(disc / 2 + size * 0.025 * pop, light)
  circle(disc / 2, spec.logo.color)
  ctx.drawImage(logo, (size - icon) / 2, (size - icon) / 2, icon, icon)
}

export async function renderQr(spec: QrSpec) {
  const canvas = document.createElement("canvas")
  drawQr(canvas, await prepareQr(spec))
  return canvas
}

/** Avoids canvas.toBlob, which Chrome delays by up to a second during animations. */
export async function qrBlob(spec: QrSpec) {
  const png = (await renderQr(spec)).toDataURL("image/png")
  return (await fetch(png)).blob()
}

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  // Revoking at once can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** The blob is passed as a promise because Safari needs write() inside the click. */
export function copyPng(blob: Promise<Blob>) {
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    return Promise.reject(new Error("Clipboard images are not supported"))
  }
  return navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
}

export function fileSlug(text: string, fallback = "qr") {
  return (
    text
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || fallback
  )
}

export function qrErrorMessage(error: unknown) {
  return error instanceof Error && /too big|too much/i.test(error.message)
    ? "That is more data than a QR code can hold. Shorten the text or lower the error correction."
    : "Check your input and try again."
}

export const isHexColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value)

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Describes why scanners may struggle with a color pair, or returns null. */
export function colorWarning(dark: string, light: string) {
  const front = luminance(dark)
  const back = luminance(light)
  const ratio =
    (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
  if (ratio < 3) return "These colors are too similar for many scanners."
  if (front > back) {
    return "Some scanners cannot read a light pattern on a dark background."
  }
  return null
}

const escapeWifi = (value: string) => value.replace(/([\\;,:"])/g, "\\$1")

export function wifiPayload(network: {
  ssid: string
  password: string
  security: string
  hidden: boolean
}) {
  const password = network.security === "nopass" ? "" : network.password
  return `WIFI:T:${network.security};S:${escapeWifi(network.ssid)};P:${escapeWifi(password)};H:${network.hidden};;`
}
