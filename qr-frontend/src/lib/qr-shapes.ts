import { Color, Euler, Quaternion, Vector3 } from "three"

export type Shape = "tree" | "heart" | "globe"

/** Where one block sits while the blocks form a shape. */
export interface Block {
  position: Vector3
  rotation: Quaternion
  size: number
  /** Fixed color, such as bark; null follows the color of the code. */
  color: Color | null
  /** Used when the code itself is black or gray. */
  fallback: Color
}

/** How far the plate is turned while a shape stands on it. */
export const VIEW_TURN = Math.PI / 4

const UP = new Vector3(0, 1, 0)
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/** Repeatable random numbers, so a code always grows the same shape. */
export function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Evenly spread direction number `index` out of `total`. */
function spread(index: number, total: number) {
  const y = 1 - (2 * (index + 0.5)) / total
  const radius = Math.sqrt(1 - y * y)
  const angle = index * GOLDEN_ANGLE
  return new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
}

const BARK = ["#5b3a29", "#6f4a35", "#7d5640"]
const BLOSSOM = ["#f9a8c4", "#f584ac", "#fbc4d6", "#ef6c9a"]
/** x, y, z and radius of each part of the crown. */
const CROWN = [
  [0, 6.3, 0, 1.9],
  [1.7, 5.4, 0.4, 1.5],
  [-1.7, 5.3, 0.3, 1.5],
  [0.2, 5.2, 1.7, 1.4],
  [-0.2, 5.5, -1.6, 1.4],
  [1, 6.9, -0.7, 1.2],
]

function tree(count: number, random: () => number): Block[] {
  const pick = (colors: string[]) =>
    new Color(colors[Math.floor(random() * colors.length)])
  const turn = (amount: number) =>
    new Quaternion().setFromEuler(
      new Euler(random() * amount, random() * Math.PI, random() * amount)
    )
  const bark = Math.round(count * 0.16)
  const blocks: Block[] = []
  for (let i = 0; i < bark; i++) {
    const height = i / bark
    const angle = i * GOLDEN_ANGLE
    const radius = 0.22 + 0.75 * (1 - height) ** 5
    blocks.push({
      position: new Vector3(
        Math.cos(angle) * radius + Math.sin(height * 3) * 0.25,
        0.2 + height * 4.6,
        Math.sin(angle) * radius
      ),
      rotation: turn(0.3),
      size: Math.min(4.2 / Math.sqrt(bark), 0.8),
      color: pick(BARK),
      fallback: new Color(BARK[0]),
    })
  }
  const total = CROWN.reduce((sum, [, , , r]) => sum + r * r, 0)
  while (blocks.length < count) {
    let at = random() * total
    const own = CROWN.find(([, , , r]) => (at -= r * r) <= 0) ?? CROWN[0]
    const position = spread(random() * 1000, 1000)
      .multiplyScalar(own[3])
      .add(new Vector3(own[0], own[1], own[2]))
    const buried = CROWN.some(
      ([x, y, z, r]) =>
        Math.hypot(position.x - x, position.y - y, position.z - z) < r * 0.85
    )
    if (buried) continue
    blocks.push({
      position,
      rotation: turn(Math.PI),
      size: (12.5 / Math.sqrt(count - bark)) * (0.8 + random() * 0.5),
      color: null,
      fallback: pick(BLOSSOM),
    })
  }
  return blocks
}

/** Distance from the middle of a heart to its surface. */
function heartRadius({ x, y, z }: Vector3) {
  let inside = 0
  let outside = 2
  for (let i = 0; i < 20; i++) {
    const r = (inside + outside) / 2
    const [a, b, c] = [(x * r) ** 2, (z * r) ** 2, y * r]
    const value =
      (a + 2.25 * b + c * c - 1) ** 3 - a * c ** 3 - 0.1125 * b * c ** 3
    if (value < 0) inside = r
    else outside = r
  }
  return inside
}

function heart(count: number, random: () => number): Block[] {
  // Turned so the front faces the viewer, who looks at a corner of the plate.
  const turn = new Quaternion().setFromAxisAngle(UP, -VIEW_TURN)
  return Array.from({ length: count }, (_, i) => {
    const direction = spread(i, count)
    const radius = heartRadius(direction) * 2.7
    direction.applyQuaternion(turn)
    return {
      position: direction
        .clone()
        .multiplyScalar(radius)
        .add(new Vector3(0, 3.7, 0)),
      rotation: new Quaternion().setFromUnitVectors(UP, direction),
      size: 11 / Math.sqrt(count),
      color: null,
      fallback: new Color("#e11d48").offsetHSL(0, 0, random() * 0.12 - 0.04),
    }
  })
}

function globe(count: number, random: () => number): Block[] {
  return Array.from({ length: count }, (_, i) => {
    const direction = spread(i, count)
    const { x, y, z } = direction
    const land =
      Math.sin(x * 3.1 + 1) + Math.sin(y * 3.7 + z * 2) + Math.sin(z * 4.3) > 0.5
    return {
      position: direction
        .clone()
        .multiplyScalar(land ? 2.85 : 2.7)
        .add(new Vector3(0, 3.7, 0)),
      rotation: new Quaternion().setFromUnitVectors(UP, direction),
      size: 10.5 / Math.sqrt(count),
      color: null,
      fallback: new Color(land ? "#22a565" : "#2f80ed").offsetHSL(
        0,
        0,
        random() * 0.08 - 0.04
      ),
    }
  })
}

const SHAPES = { tree, heart, globe }

export const createShape = (shape: Shape, count: number, random: () => number) =>
  SHAPES[shape](count, random)
