import { PLATFORMS } from "@/lib/platforms"
import {
  type Corners,
  type ErrorLevel,
  isStyleValid,
  type Matrix,
  type QrSpec,
  qrSvg,
} from "@/lib/qr"

/** Longer addresses get cut off by some mail and chat apps. */
const MAX_LINK = 1800
const LEVELS: ErrorLevel[] = ["L", "M", "Q", "H"]
const MATRICES: Matrix[] = ["square", "smooth", "rounded", "dots"]
const CORNERS: Corners[] = ["square", "rounded", "circle"]

export const isWifi = (data: string) => /^WIFI:/i.test(data)

/**
 * Address of a page that shows the code, or null when the code should only be
 * shared as an image. Everything sits after the #, which browsers never send
 * to a server.
 */
export function shareLink(spec: QrSpec) {
  // A link stays in chat histories; a WiFi password should not.
  if (isWifi(spec.data)) return null
  const { data, dark, gradient, cornerColor, light, matrix, corners, level } =
    spec
  const platform = PLATFORMS.find(({ logo }) => logo === spec.logo?.svg)
  const json = JSON.stringify([
    data,
    [dark, gradient, cornerColor, light],
    matrix,
    corners,
    level,
    platform?.id ?? null,
  ])
  const code = btoa(String.fromCharCode(...new TextEncoder().encode(json)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
  const link = `${window.location.origin}/share#${code}`
  return link.length > MAX_LINK ? null : link
}

/** Reads a share link. Anyone can write one, so every part is checked. */
export function readShareLink(hash: string): QrSpec | null {
  try {
    const bytes = atob(
      hash.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/")
    )
    const [data, colors, matrix, corners, level, platformId] = JSON.parse(
      new TextDecoder().decode(Uint8Array.from(bytes, (c) => c.charCodeAt(0)))
    )
    const [dark, gradient, cornerColor, light] = colors
    if (
      typeof data !== "string" ||
      !data.trim() ||
      typeof dark !== "string" ||
      typeof light !== "string" ||
      !MATRICES.includes(matrix) ||
      !CORNERS.includes(corners) ||
      !LEVELS.includes(level)
    ) {
      return null
    }
    const platform = PLATFORMS.find(({ id }) => id === platformId)
    const spec: QrSpec = {
      data,
      dark,
      gradient: gradient ?? null,
      cornerColor: cornerColor ?? null,
      light,
      matrix,
      corners,
      level,
      size: 600,
      logo: platform && { svg: platform.logo, color: platform.color },
    }
    if (!isStyleValid(spec)) return null
    // Throws when the text does not fit in a code.
    qrSvg(spec)
    return spec
  } catch {
    return null
  }
}

const MESSAGE = "Scan this QR code"

/**
 * Pages of other apps that open with the link ready to send. Facebook is left
 * out because its share page can drop everything after the #.
 */
export function shareTargets(link: string) {
  const url = encodeURIComponent(link)
  const text = encodeURIComponent(MESSAGE)
  return {
    whatsapp: `https://wa.me/?text=${text}%0A${url}`,
    telegram: `https://t.me/share/url?url=${url}&text=${text}`,
    x: `https://x.com/intent/post?text=${text}&url=${url}`,
    email: `mailto:?subject=${encodeURIComponent("QR code")}&body=${text}%0A${url}`,
  }
}
