import {
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { inCorner, type PreparedQr, QUIET_ZONE } from "@/lib/qr"
import {
  type Block,
  createRandom,
  createShape,
  type Shape,
  VIEW_TURN,
} from "@/lib/qr-shapes"

/** Side of the plate in scene units; it fills the view when seen from above. */
const PLATE = 10
const PIXELS = 640
const FOV = 24
const TOP_DISTANCE = PLATE / 2 / Math.tan((FOV * Math.PI) / 360)
const SIDE_DISTANCE = 39
const SIDE_ANGLE = 1.08
const BLOCK_HEIGHT = 0.12
const PETALS = 70

const GROW_SECONDS = 0.8
const HOLD_SECONDS = 0.35
const MORPH_SECONDS = 1.7

const clamp = (x: number) => Math.min(Math.max(x, 0), 1)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2
const easeOutBack = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2

/** One dark module: its place in the shape and its place in the code. */
interface Piece extends Block {
  shapeColor: Color
  x: number
  z: number
  codeColor: Color
  delay: number
  growDelay: number
}

function createPieces(qr: PreparedQr, shape: Shape) {
  const { spec, count, modules } = qr
  const tile = PLATE / (count + QUIET_ZONE * 2)
  const middle = (count - 1) / 2
  const start = new Color(spec.dark)
  const end = new Color(spec.gradient ?? spec.dark)
  const corner = spec.cornerColor && new Color(spec.cornerColor)
  const cells: { row: number; col: number; distance: number }[] = []
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!modules[row * count + col]) continue
      const distance =
        Math.hypot(row - middle, col - middle) / Math.hypot(middle, middle)
      cells.push({ row, col, distance })
    }
  }
  // Blocks near the middle of the shape land near the middle of the code.
  cells.sort((a, b) => a.distance - b.distance)
  const random = createRandom(cells.length)
  const blocks = createShape(shape, cells.length, random).sort(
    (a, b) =>
      Math.hypot(a.position.x, a.position.z) -
      Math.hypot(b.position.x, b.position.z)
  )
  return cells.map(({ row, col, distance }, index): Piece => {
    const block = blocks[index]
    const codeColor =
      corner && inCorner(count, row, col)
        ? corner
        : start.clone().lerp(end, (row + col) / (2 * (count - 1)))
    const isGray = codeColor.getHSL({ h: 0, s: 0, l: 0 }).s < 0.25
    return {
      ...block,
      x: (col - middle) * tile,
      z: (row - middle) * tile,
      codeColor,
      shapeColor:
        block.color ??
        (isGray
          ? block.fallback
          : codeColor.clone().offsetHSL(0, 0, 0.04 + random() * 0.16)),
      delay: distance * 0.3 + random() * 0.15,
      growDelay: (block.position.y / 8.3) * 0.45 + random() * 0.1,
    }
  })
}

/** Draws the blocks of a code as a 3D shape that falls into place as the code. */
export function createQrScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setSize(PIXELS, PIXELS, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const background = new Color()
  scene.background = background
  const camera = new PerspectiveCamera(FOV, 1, 1, 80)
  const sky = new HemisphereLight(0xffffff, 0xe8dcd6, 2.1)
  const sun = new DirectionalLight(0xffffff, 1.9)
  sun.position.set(-5, 14, 7)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.radius = 5
  sun.shadow.normalBias = 0.04
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 })
  const world = new Object3D()
  scene.add(sky, sun, world)

  const plate = new Mesh(
    new RoundedBoxGeometry(PLATE, 0.5, PLATE, 3, 0.2),
    new MeshStandardMaterial({ roughness: 0.9 })
  )
  plate.position.y = -0.25
  plate.receiveShadow = true
  world.add(plate)

  const blockMaterial = new MeshStandardMaterial({ roughness: 0.75 })
  const petals = new InstancedMesh(
    new RoundedBoxGeometry(0.16, 0.03, 0.11, 1, 0.015),
    blockMaterial,
    PETALS
  )
  petals.frustumCulled = false
  world.add(petals)
  const petalRandom = createRandom(7)
  const petalPaths = Array.from({ length: PETALS }, () => ({
    angle: petalRandom() * Math.PI * 2,
    reach: 1.5 + petalRandom() * 4,
    speed: 0.5 + petalRandom() * 0.7,
    phase: petalRandom(),
  }))

  let blocks: InstancedMesh | null = null
  let pieces: Piece[] = []
  let tile = 1
  const light = new Color()

  let frame = 0
  let time = 0
  let grow = 1
  let hold = 0
  /** 0 is the shape, 1 is the code. */
  let morph = 0
  let target = 0
  let finish: ((completed: boolean) => void) | null = null

  const matrix = new Matrix4()
  const position = new Vector3()
  const rotation = new Quaternion()
  const flat = new Quaternion()
  const scale = new Vector3()
  const color = new Color()
  const aim = new Vector3()

  const removeBlocks = () => {
    if (!blocks) return
    world.remove(blocks)
    blocks.geometry.dispose()
    blocks.dispose()
    blocks = null
  }

  const render = () => {
    if (!blocks) return
    const eased = easeInOut(morph)
    pieces.forEach((piece, i) => {
      const k = easeInOut(clamp((morph - piece.delay) / 0.55))
      const size =
        piece.size * easeOutBack(clamp((grow - piece.growDelay) / 0.45))
      position.set(
        mix(piece.position.x, piece.x, k),
        mix(piece.position.y, BLOCK_HEIGHT / 2, k) + Math.sin(k * Math.PI) * 0.8,
        mix(piece.position.z, piece.z, k)
      )
      rotation.slerpQuaternions(piece.rotation, flat, k)
      scale.set(
        Math.max(mix(size, tile, k), 1e-4),
        Math.max(mix(size, BLOCK_HEIGHT, k), 1e-4),
        Math.max(mix(size, tile, k), 1e-4)
      )
      blocks!.setMatrixAt(i, matrix.compose(position, rotation, scale))
      blocks!.setColorAt(i, color.lerpColors(piece.shapeColor, piece.codeColor, k))
    })
    blocks.instanceMatrix.needsUpdate = true
    blocks.instanceColor!.needsUpdate = true

    // Loose petals drift while the shape stands and scatter as it falls apart.
    const petalSize = clamp((grow - 0.6) / 0.4) * (1 - clamp((morph - 0.5) / 0.3))
    petals.visible = petalSize > 0
    petalPaths.forEach(({ angle, reach, speed, phase }, i) => {
      const fall = (time * speed * 0.3 + phase) % 1
      const turn = angle + time * 0.4
      const out = reach * (1 + eased * 0.8)
      position.set(Math.cos(turn) * out, 6 * (1 - fall), Math.sin(turn) * out)
      rotation.setFromAxisAngle(aim.set(phase, 1, speed).normalize(), time * 3 + angle)
      // Shrinks at both ends of the fall, so petals never pop in or out.
      scale.setScalar(Math.max(petalSize * Math.sin(fall * Math.PI), 1e-4))
      petals.setMatrixAt(i, matrix.compose(position, rotation, scale))
    })
    petals.instanceMatrix.needsUpdate = true

    world.rotation.y = mix(VIEW_TURN + Math.sin(time * 0.6) * 0.3, 0, eased)
    background.copy(light).multiplyScalar(mix(0.93, 1, eased))
    sun.shadow.intensity = 1 - eased
    const angle = mix(SIDE_ANGLE, 0.0001, eased)
    const distance = mix(SIDE_DISTANCE, TOP_DISTANCE, eased)
    aim.set(0, mix(2.7, 0, eased), 0)
    camera.position.set(
      0,
      aim.y + Math.cos(angle) * distance,
      Math.sin(angle) * distance
    )
    camera.lookAt(aim)
    renderer.render(scene, camera)
  }

  const settle = (completed: boolean) => {
    const done = finish
    finish = null
    done?.(completed)
  }

  const stop = () => {
    cancelAnimationFrame(frame)
    settle(false)
  }

  const start = () => {
    let previous = performance.now()
    const step = (now: number) => {
      // Capped, so a slow frame delays the animation and never skips it.
      const delta = Math.min(Math.max(now - previous, 0), 50) / 1000
      previous = now
      time += delta
      if (grow < 1) grow = Math.min(grow + delta / GROW_SECONDS, 1)
      else if (hold > 0) hold -= delta
      else {
        const change = delta / MORPH_SECONDS
        morph =
          morph < target
            ? Math.min(morph + change, target)
            : Math.max(morph - change, target)
      }
      render()
      if (grow === 1 && hold <= 0 && morph === target) settle(true)
      // The finished code stands still; the shape keeps swaying.
      if (morph < 1 || target < 1) frame = requestAnimationFrame(step)
    }
    render()
    frame = requestAnimationFrame(step)
  }

  const load = (qr: PreparedQr, shape: Shape) => {
    removeBlocks()
    pieces = createPieces(qr, shape)
    tile = PLATE / (qr.count + QUIET_ZONE * 2)
    // Large codes have thousands of blocks, too small to show round edges.
    const detail = pieces.length > 2500 ? 1 : 2
    blocks = new InstancedMesh(
      new RoundedBoxGeometry(1, 1, 1, detail, 0.14),
      blockMaterial,
      pieces.length
    )
    blocks.instanceMatrix.setUsage(DynamicDrawUsage)
    blocks.castShadow = blocks.receiveShadow = true
    blocks.frustumCulled = false
    world.add(blocks)
    light.set(qr.spec.light)
    plate.material.color.copy(light)
    for (let i = 0; i < PETALS; i++) {
      petals.setColorAt(i, pieces[pieces.length - 1 - (i % 40)].shapeColor)
    }
    petals.instanceColor!.needsUpdate = true
  }

  const moveTo = (next: 0 | 1) => {
    stop()
    target = next
    return new Promise<boolean>((resolve) => {
      finish = resolve
      start()
    })
  }

  return {
    /** Grows the shape, then drops it into the code. False when interrupted. */
    play(qr: PreparedQr, shape: Shape) {
      stop()
      load(qr, shape)
      grow = morph = 0
      hold = HOLD_SECONDS
      return moveTo(1)
    },
    /** Lifts the code back into the shape, which then stays. */
    open(qr: PreparedQr, shape: Shape) {
      stop()
      load(qr, shape)
      grow = morph = 1
      hold = 0
      return moveTo(0)
    },
    /** Drops the open shape back into the code. */
    close: () => moveTo(1),
    stop,
    dispose() {
      stop()
      removeBlocks()
      plate.geometry.dispose()
      plate.material.dispose()
      petals.geometry.dispose()
      petals.dispose()
      blockMaterial.dispose()
      sun.dispose()
      renderer.dispose()
    },
  }
}
