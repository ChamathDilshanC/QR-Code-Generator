import QRCode from "qrcode"

export type ErrorLevel = "L" | "M" | "Q" | "H"
export type Matrix = "square" | "smooth" | "rounded" | "dots"
export type Corners = "square" | "rounded" | "circle"

export interface QrLogo {
  /** Inline SVG markup sized 96 by 96, drawn in white on a colored disc. */
  svg: string
  color: string
}

export interface QrStyle {
  dark: string
  /** Second pattern color; the pattern fades to it diagonally. */
  gradient: string | null
  /** Color of the three corner squares; follows the pattern when null. */
  cornerColor: string | null
  light: string
  matrix: Matrix
  corners: Corners
}

export interface QrSpec extends QrStyle {
  data: string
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

export const CLASSIC_STYLE: QrStyle = {
  dark: "#000000",
  gradient: null,
  cornerColor: null,
  light: "#ffffff",
  matrix: "smooth",
  corners: "rounded",
}

/** Quiet zone around the code, in modules. */
export const QUIET_ZONE = 2
/** Side of a corner square, in modules. */
const CORNER = 7

/** True for modules that belong to one of the three corner squares. */
export const inCorner = (count: number, row: number, col: number) =>
  (row < CORNER && (col < CORNER || col >= count - CORNER)) ||
  (row >= count - CORNER && col < CORNER)

function loadSvg(svg: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("The logo could not be loaded"))
    image.src = svgUrl(svg)
  })
}

const svgUrl = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

function encode(spec: QrSpec): PreparedQr {
  const { modules } = QRCode.create(spec.data, {
    errorCorrectionLevel: spec.level,
  })
  return { spec, count: modules.size, modules: modules.data }
}

export async function prepareQr(spec: QrSpec): Promise<PreparedQr> {
  const qr = encode(spec)
  return { ...qr, logo: spec.logo && (await loadSvg(spec.logo.svg)) }
}

/** Rectangle with a radius for each corner, clockwise from the top left. */
interface Box {
  x: number
  y: number
  w: number
  h: number
  r: number[]
}

interface Piece {
  /** Overlapping boxes cut holes in each other. */
  boxes: Box[]
  /** Distance from the centre of the code, 0 to 1. */
  distance: number
  jitter: number
}

const CORNER_RADII: Record<Corners, [number, number, number]> = {
  square: [0, 0, 0],
  rounded: [2, 1.2, 0.8],
  circle: [3.5, 2.5, 1.5],
}

/** Turns the code into shapes that both the canvas and the SVG export draw. */
function layoutQr({ spec, count, modules }: PreparedQr) {
  const unit = spec.size / (count + QUIET_ZONE * 2)
  // Shared rounded edges keep neighbouring modules free of hairline gaps.
  const edge = (index: number) => Math.round((index + QUIET_ZONE) * unit)
  const middle = (count - 1) / 2
  const reach = Math.hypot(middle, middle)
  const filled = (row: number, col: number) =>
    row >= 0 &&
    col >= 0 &&
    row < count &&
    col < count &&
    !inCorner(count, row, col) &&
    Boolean(modules[row * count + col])

  const box = (row: number, col: number, span: number, r: number[]): Box => {
    const x = edge(col)
    const y = edge(row)
    return { x, y, w: edge(col + span) - x, h: edge(row + span) - y, r }
  }
  const inset = (row: number, col: number, gap: number, radius: number): Box => {
    const side = unit * (1 - gap)
    return {
      x: (col + QUIET_ZONE) * unit + (unit - side) / 2,
      y: (row + QUIET_ZONE) * unit + (unit - side) / 2,
      w: side,
      h: side,
      r: Array(4).fill(side * radius),
    }
  }

  const cells: Piece[] = []
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!filled(row, col)) continue
      let shape: Box
      if (spec.matrix === "dots") shape = inset(row, col, 0.08, 0.5)
      else if (spec.matrix === "rounded") shape = inset(row, col, 0.06, 0.32)
      else if (spec.matrix === "square") shape = box(row, col, 1, [0, 0, 0, 0])
      else {
        // A corner is round only where no neighbour touches it.
        const up = filled(row - 1, col)
        const down = filled(row + 1, col)
        const left = filled(row, col - 1)
        const right = filled(row, col + 1)
        const round = (open: boolean) => (open ? unit / 2 : 0)
        shape = box(row, col, 1, [
          round(!up && !left),
          round(!up && !right),
          round(!down && !right),
          round(!down && !left),
        ])
      }
      cells.push({
        boxes: [shape],
        distance: Math.hypot(row - middle, col - middle) / reach,
        jitter: ((row * 73 + col * 151) % 97) / 97,
      })
    }
  }

  const far = count - CORNER
  const corners = [
    [0, 0],
    [0, far],
    [far, 0],
  ].map(([row, col]): Piece => ({
    boxes: CORNER_RADII[spec.corners].map((radius, ring) =>
      box(row + ring, col + ring, CORNER - ring * 2, Array(4).fill(radius * unit))
    ),
    distance: 0.8,
    jitter: 0,
  }))
  return { cells, corners }
}

const easeOutBack = (p: number) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2

const LOGO_DISC = 0.15
const LOGO_RING = 0.025

/** Draws the code; progress below 1 draws a frame of the build-up from the centre. */
export function drawQr(
  canvas: HTMLCanvasElement,
  qr: PreparedQr,
  progress = 1
) {
  const { spec, logo } = qr
  const { size, dark, gradient, cornerColor, light } = spec
  // Compare both sides: a new canvas is 300 by 150, not square.
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = canvas.height = size
  }
  // Drawn on the CPU: the code is small and gets read back for the PNG.
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.fillStyle = light
  ctx.fillRect(0, 0, size, size)

  let pattern: string | CanvasGradient = dark
  if (gradient) {
    pattern = ctx.createLinearGradient(0, 0, size, size)
    pattern.addColorStop(0, dark)
    pattern.addColorStop(1, gradient)
  }

  const drawPiece = ({ boxes, distance, jitter }: Piece) => {
    let scale = 1
    if (progress < 1) {
      const local = (progress - distance * 0.55 - jitter * 0.15) / 0.3
      if (local <= 0) return
      if (local < 1) scale = easeOutBack(local)
    }
    ctx.beginPath()
    const outer = boxes[0]
    const cx = outer.x + outer.w / 2
    const cy = outer.y + outer.h / 2
    for (const { x, y, w, h, r } of boxes) {
      ctx.roundRect(
        cx + (x - cx) * scale,
        cy + (y - cy) * scale,
        w * scale,
        h * scale,
        r.map((radius) => radius * scale)
      )
    }
    ctx.fill("evenodd")
  }
  const { cells, corners } = layoutQr(qr)
  ctx.fillStyle = pattern
  cells.forEach(drawPiece)
  ctx.fillStyle = cornerColor ?? pattern
  corners.forEach(drawPiece)

  if (!logo || !spec.logo) return
  const pop = progress >= 1 ? 1 : easeOutBack(Math.max((progress - 0.7) / 0.3, 0))
  if (pop <= 0) return
  const disc = size * LOGO_DISC * pop
  const icon = disc * 0.6
  const circle = (radius: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  circle(disc / 2 + size * LOGO_RING * pop, light)
  circle(disc / 2, spec.logo.color)
  ctx.drawImage(logo, (size - icon) / 2, (size - icon) / 2, icon, icon)
}

function piecePath({ boxes }: Piece) {
  const n = (value: number) => +value.toFixed(2)
  return boxes
    .map(({ x, y, w, h, r: [a, b, c, d] }) => {
      const arc = (r: number, dx: number, dy: number) =>
        r ? `a${n(r)} ${n(r)} 0 0 1 ${n(dx)} ${n(dy)}` : ""
      return (
        `M${n(x + a)} ${n(y)}H${n(x + w - b)}${arc(b, b, b)}` +
        `V${n(y + h - c)}${arc(c, -c, c)}H${n(x + d)}${arc(d, -d, -d)}` +
        `V${n(y + a)}${arc(a, a, -a)}Z`
      )
    })
    .join("")
}

/** Scalable version of the finished code. */
export function qrSvg(spec: QrSpec) {
  const { cells, corners } = layoutQr(encode(spec))
  const { size, dark, gradient, cornerColor, light, logo } = spec
  const pattern = gradient ? "url(#g)" : dark
  const path = (pieces: Piece[], fill: string) =>
    `<path fill="${fill}" fill-rule="evenodd" d="${pieces.map(piecePath).join("")}"/>`
  let body = `<rect width="${size}" height="${size}" fill="${light}"/>`
  if (gradient) {
    body +=
      `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}">` +
      `<stop stop-color="${dark}"/><stop offset="1" stop-color="${gradient}"/></linearGradient>`
  }
  body += path(cells, pattern) + path(corners, cornerColor ?? pattern)
  if (logo) {
    const middle = size / 2
    const disc = size * LOGO_DISC
    const icon = disc * 0.6
    const at = (size - icon) / 2
    body +=
      `<circle cx="${middle}" cy="${middle}" r="${disc / 2 + size * LOGO_RING}" fill="${light}"/>` +
      `<circle cx="${middle}" cy="${middle}" r="${disc / 2}" fill="${logo.color}"/>` +
      logo.svg.replace(
        'width="96" height="96"',
        `x="${at}" y="${at}" width="${icon}" height="${icon}"`
      )
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`
}

/** Address for an image element that shows the code. */
export const qrSvgUrl = (spec: QrSpec) => svgUrl(qrSvg(spec))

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

/** False while a hex value is still being typed. */
export const isStyleValid = ({ dark, gradient, cornerColor, light }: QrStyle) =>
  [dark, gradient, cornerColor, light].every(
    (color) => color === null || isHexColor(color)
  )

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Describes why scanners may struggle with the colors, or returns null. */
export function colorWarning({ dark, gradient, cornerColor, light }: QrStyle) {
  const back = luminance(light)
  const fronts = [dark, gradient, cornerColor]
    .filter((color) => color !== null)
    .map(luminance)
  const ratio = (front: number) =>
    (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
  if (fronts.some((front) => ratio(front) < 3)) {
    return "These colors are too similar for many scanners."
  }
  if (fronts.some((front) => front > back)) {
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
