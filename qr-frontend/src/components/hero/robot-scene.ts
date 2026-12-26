import * as THREE from "three"
import {
  addRim,
  createStudio,
  disposeTree,
  glossyMaterial,
  HEAD_RIM,
  HEAD_TINT,
  radialTexture,
} from "./robot-materials"
import {
  collectMeshes,
  fallbackArms,
  fallbackHead,
  loadModels,
  prepareArms,
  prepareHead,
  roundedRect,
  wrapOnSphere,
} from "./robot-models"

const FRONT = new THREE.Vector3(0, 0, 1)
const { clamp } = THREE.MathUtils

interface Arm {
  group: THREE.Group
  x: number
  y: number
  rz: number
  phase: number
}

interface Eye {
  group: THREE.Group
  pupil: THREE.Group
}

export interface RobotSceneElements {
  hero: HTMLElement
  /** Element the canvas is mounted into. */
  stage: HTMLElement
  /** Text block; on mobile the robot is placed in the space above it. */
  copy: HTMLElement
  loader: HTMLElement
}

/** Lets the browser handle input and painting between heavy steps. */
const nextTask = () => new Promise((resolve) => setTimeout(resolve))

/**
 * Mounts the interactive robot. Throws when WebGL is unavailable.
 * Returns a function that stops the loop and frees all GPU resources.
 *
 * Glows are soft sprites, not a bloom pass, so integrated graphics keep 60 fps
 * on high-resolution screens (24 with bloom).
 */
export function createRobotScene({
  hero,
  stage,
  copy,
  loader,
}: RobotSceneElements) {
  const canvas = document.createElement("canvas")
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  })
  stage.append(canvas)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.outputColorSpace = THREE.SRGBColorSpace
  // The check waits for the GPU, so it only runs during development.
  renderer.debug.checkShaderErrors = import.meta.env.DEV

  const scene = new THREE.Scene()
  scene.background = new THREE.Color("#0b0b11")
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100)

  scene.add(new THREE.HemisphereLight(0xdcd8f0, 0x1a0f3a, 2.3))
  const key = new THREE.DirectionalLight(0xffffff, 0.55)
  key.position.set(-3, 4, 5)
  scene.add(key)

  const glowTex = radialTexture([
    [0, "rgba(160,120,255,1)"],
    [0.25, "rgba(124,77,255,.55)"],
    [0.6, "rgba(90,50,230,.12)"],
    [1, "rgba(60,30,200,0)"],
  ])
  const irisTex = radialTexture([
    [0, "#d7c9ff"],
    [0.45, "#a07bff"],
    [0.8, "#7646f2"],
    [1, "#5c2fe0"],
  ])
  const glow = (opacity: number) => ({
    map: glowTex,
    opacity,
    transparent: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    depthWrite: false,
  })

  // robot floats, body turns a little with the arms, head turns fully.
  const robot = new THREE.Group()
  const body = new THREE.Group()
  const head = new THREE.Group()
  robot.visible = false
  robot.add(body, head)
  scene.add(robot)

  const haze = new THREE.Sprite(new THREE.SpriteMaterial(glow(0.16)))
  haze.scale.setScalar(7.5)
  haze.position.set(0, 0.1, -3)
  scene.add(haze)

  const floorMaterial = new THREE.MeshBasicMaterial(glow(0.7))
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), floorMaterial)
  floor.position.set(0, -2.05, -0.6)
  floor.scale.set(3.4, 0.42, 1)
  scene.add(floor)

  const eyes: Eye[] = []
  const arms: Arm[] = []
  const antennaGlows: THREE.SpriteMaterial[] = []

  // Robot --------------------------------------------------------------------
  /** Points normals away from the centre so reflections are perfectly smooth. */
  function sphereNormals(meshes: THREE.Mesh[], radius: number) {
    const point = new THREE.Vector3()
    for (const mesh of meshes) {
      const position = mesh.geometry.getAttribute("position")
      const normal = mesh.geometry.getAttribute("normal")
      const toLocal = new THREE.Matrix3()
        .getNormalMatrix(mesh.matrixWorld)
        .invert()
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        if (Math.abs(point.length() - radius) > radius * 0.07) continue
        point.applyMatrix3(toLocal).normalize()
        normal.setXYZ(i, point.x, point.y, point.z)
      }
      normal.needsUpdate = true
    }
  }

  function addVisor(radius: number) {
    const layer = (
      shape: THREE.Shape,
      r: number,
      offset: number,
      order: number,
      material: THREE.MeshPhysicalMaterialParameters
    ) => {
      const mesh = new THREE.Mesh(
        wrapOnSphere(shape, r),
        new THREE.MeshPhysicalMaterial({
          ...material,
          polygonOffset: true,
          polygonOffsetFactor: offset,
          polygonOffsetUnits: offset,
        })
      )
      mesh.renderOrder = order
      head.add(mesh)
    }
    layer(roundedRect(1.86, 1.12, 0.46, -0.07), radius * 1.03, -6, 3, {
      color: "#0c0c10",
      roughness: 0.3,
      metalness: 0.3,
      clearcoat: 0.8,
    })
    layer(roundedRect(1.74, 1, 0.4, -0.07), radius * 1.036, -8, 4, {
      color: "#000000",
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.9,
    })
  }

  function addEye(x: number, radius: number) {
    const y = -0.08
    const group = new THREE.Group()
    group.position.set(x, y, Math.sqrt((radius * 1.055) ** 2 - x * x - y * y))
    group.quaternion.setFromUnitVectors(
      FRONT,
      group.position.clone().normalize()
    )
    // Drawn over everything, so the visor never hides the eyes. Without a depth
    // test each layer needs its own order, or a turned head shuffles them.
    const part = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      [px, py, pz]: [number, number, number],
      order: number,
      material: THREE.MeshBasicMaterialParameters
    ) => {
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({
          transparent: true,
          toneMapped: false,
          depthWrite: false,
          depthTest: false,
          ...material,
        })
      )
      mesh.position.set(px, py, pz)
      mesh.renderOrder = order
      parent.add(mesh)
    }
    const pupil = new THREE.Group()
    group.add(pupil)
    part(group, new THREE.CircleGeometry(0.55, 48), [0, 0, -0.004], 9, {
      ...glow(0.9),
    })
    part(group, new THREE.RingGeometry(0.168, 0.212, 64), [0, 0, 0], 10, {
      color: new THREE.Color(0.72, 0.55, 1),
    })
    part(group, new THREE.CircleGeometry(0.17, 64), [0, 0, 0.001], 11, {
      map: irisTex,
      color: new THREE.Color(1, 0.95, 1.15),
    })
    part(pupil, new THREE.CircleGeometry(0.083, 48), [0, 0, 0.003], 12, {
      color: "#07040f",
    })
    part(pupil, new THREE.CircleGeometry(0.022, 24), [0.032, 0.034, 0.005], 13, {
      color: "#ffffff",
    })
    head.add(group)
    eyes.push({ group, pupil })
  }

  /** Puts a glowing ball on the tip of each antenna rod. */
  function addAntennaBalls(meshes: THREE.Mesh[]) {
    const points: THREE.Vector3[] = []
    const point = new THREE.Vector3()
    for (const mesh of meshes) {
      const position = mesh.geometry.getAttribute("position")
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        if (point.y > 0.75 && Math.abs(point.x) > 0.15) {
          points.push(point.clone())
        }
      }
    }
    for (const side of [-1, 1]) {
      const own = points.filter(({ x }) => x * side > 0)
      if (own.length === 0) continue
      const top = own.reduce((a, b) => (b.y > a.y ? b : a))
      const near = own.filter((other) => other.distanceTo(top) < 0.2)
      const centre = near
        .reduce((sum, other) => sum.add(other), new THREE.Vector3())
        .divideScalar(near.length)
      centre.y = Math.max(centre.y, top.y - 0.1)

      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.118, 48, 32),
        new THREE.MeshPhysicalMaterial({
          color: "#8b62ff",
          emissive: "#6a3dff",
          emissiveIntensity: 1.5,
          roughness: 0.22,
          clearcoat: 1,
          clearcoatRoughness: 0.14,
        })
      )
      ball.position.copy(centre)
      const material = new THREE.SpriteMaterial(glow(0.85))
      const halo = new THREE.Sprite(material)
      halo.scale.setScalar(0.7)
      halo.position.copy(centre)
      head.add(ball, halo)
      antennaGlows.push(material)
    }
  }

  function mountHead(model: THREE.Object3D) {
    head.add(model)
    robot.updateMatrixWorld(true)
    const hit = new THREE.Raycaster(
      new THREE.Vector3(0, 0, 5),
      new THREE.Vector3(0, 0, -1)
    ).intersectObject(model, true)[0]
    const radius = clamp(hit ? hit.point.length() : 1, 0.85, 1.1)
    const meshes = collectMeshes(model).filter(
      (mesh) => mesh.material instanceof THREE.MeshPhysicalMaterial
    )
    sphereNormals(meshes, radius)

    // The model's outline is visibly polygonal; a true sphere just above the
    // surface gives it a clean edge. Ear caps and antennas still poke through.
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.006, 96, 64),
      glossyMaterial(HEAD_TINT)
    )
    addRim(shell, HEAD_RIM)
    head.add(shell)

    addVisor(radius)
    addEye(-0.43, radius)
    addEye(0.43, radius)
    addAntennaBalls(meshes)
  }

  function mountArms(groups: THREE.Group[]) {
    groups.forEach((group, index) => {
      const side = index === 0 ? -1 : 1
      const arm = {
        group,
        x: side * 1.32,
        y: -0.72,
        rz: side * 0.62,
        phase: index * Math.PI * 0.85,
      }
      group.position.set(arm.x, arm.y, 0.15)
      body.add(group)
      arms.push(arm)
    })
  }

  // Layout -------------------------------------------------------------------
  let W = 1
  let H = 1
  let isMobile = false
  let started = false
  const anchor = new THREE.Vector2()

  function layout() {
    W = Math.max(hero.clientWidth, 1)
    H = Math.max(hero.clientHeight, 1)
    isMobile = W <= 860
    renderer.setSize(W, H, false)

    let robotPx: number
    if (isMobile) {
      const copyTop =
        copy.getBoundingClientRect().top - hero.getBoundingClientRect().top
      const room = Math.max(copyTop - 62, 220)
      robotPx = Math.min(room * 0.92, W * 0.82)
      anchor.set(W / 2, 62 + room * 0.5)
    } else {
      robotPx = Math.min(H * 0.62, W * 0.4, 640)
      anchor.set(W * 0.695, H * 0.5 + 8)
    }
    const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    camera.aspect = W / H
    camera.position.z = (3.4 * H) / (robotPx * 2 * halfFov)
    // Shifts the picture so the robot sits on the anchor without perspective skew.
    camera.setViewOffset(W, H, W / 2 - anchor.x, H / 2 - anchor.y, W, H)
    camera.updateProjectionMatrix()
    loader.style.left = `${anchor.x}px`
    loader.style.top = `${anchor.y}px`
    // Resizing clears the canvas; redraw now to avoid a flash.
    if (started) renderer.render(scene, camera)
  }

  // Interaction --------------------------------------------------------------
  const lifetime = new AbortController()
  const aim = new THREE.Vector2()
  const look = new THREE.Vector2()
  let lastMove = -Infinity

  function point(clientX: number, clientY: number) {
    const rect = hero.getBoundingClientRect()
    const rx = isMobile ? W * 0.5 : Math.max(W * 0.55, 500)
    const ry = isMobile ? H * 0.5 : Math.max(H * 0.55, 400)
    aim.set(
      clamp((clientX - rect.left - anchor.x) / rx, -1.2, 1.2),
      clamp((clientY - rect.top - anchor.y) / ry, -1.2, 1.2)
    )
    lastMove = performance.now()
  }
  const passive = { passive: true, signal: lifetime.signal }
  const onPointer = (event: PointerEvent) => point(event.clientX, event.clientY)
  window.addEventListener("pointermove", onPointer, passive)
  window.addEventListener("pointerdown", onPointer, passive)
  window.addEventListener(
    "touchmove",
    (event) => {
      const touch = event.touches[0]
      if (touch) point(touch.clientX, touch.clientY)
    },
    passive
  )

  // Animation ----------------------------------------------------------------
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
  let intro = 0
  let time = 0
  let previous = performance.now()
  let blinkAt = 2.5
  let frame = 0
  let running = false

  function animateRobot(dt: number, bob: number, m: number) {
    const t = time
    intro = Math.min(intro + dt * 1.4, 1)
    const k = intro - 1
    robot.scale.setScalar(Math.max(1 + 2.4 * k ** 3 + 1.4 * k ** 2, 0.001))
    robot.position.y = bob
    head.rotation.set(
      look.y * 0.42,
      look.x * 0.5,
      -look.x * 0.06 + Math.sin(t * 1.1) * 0.015 * m
    )
    body.rotation.set(look.y * 0.12, look.x * 0.28, 0)

    for (const { group, x, y, rz, phase } of arms) {
      const side = Math.sign(x)
      const w = Math.sin(t * 2 + phase)
      group.position.y = y + w * 0.13 * m - bob * 0.35
      group.position.x = x + side * look.x * -0.04
      group.rotation.z = rz + w * 0.12 * side * m
      group.rotation.x = Math.sin(t * 1.3 + phase) * 0.08 * m
    }

    const blink = (t - blinkAt) / 0.32
    const lid = blink > 0 && blink < 1 ? 1 - Math.sin(blink * Math.PI) * 0.92 : 1
    if (blink >= 1) blinkAt = t + 2.5 + Math.random() * 3.5
    for (const { group, pupil } of eyes) {
      group.scale.y = lid
      pupil.position.set(
        clamp(look.x * 0.075, -0.07, 0.07),
        clamp(-look.y * 0.06, -0.06, 0.06),
        0
      )
    }
    for (const material of antennaGlows) {
      material.opacity = 0.7 * (0.85 + Math.sin(t * 1.6) * 0.15) + 0.15
    }
  }

  function animate(now: number) {
    frame = requestAnimationFrame(animate)
    const dt = clamp((now - previous) / 1000, 0, 0.05)
    previous = now
    time += dt
    const m = reducedMotion.matches ? 0.25 : 1

    if (now - lastMove > 3500) {
      aim.set(Math.sin(time * 0.45) * 0.45, Math.sin(time * 0.31 + 1.2) * 0.2)
    }
    look.lerp(aim, 1 - Math.pow(0.0025, dt))

    const bob = Math.sin(time * 1.6) * 0.09 * m
    if (robot.visible) animateRobot(dt, bob, m)
    floor.scale.set(3.4 - bob * 3, 0.42 - bob * 0.4, 1)
    floorMaterial.opacity = 0.7 + (0.09 - bob) * 1.5
    renderer.render(scene, camera)
  }

  function setRunning(next: boolean) {
    if (next === running) return
    running = next
    cancelAnimationFrame(frame)
    if (next) {
      previous = performance.now()
      frame = requestAnimationFrame(animate)
    }
  }

  const resize = new ResizeObserver(layout)
  const visibility = new IntersectionObserver(([entry]) =>
    setRunning(entry.isIntersecting)
  )

  // Start-up -----------------------------------------------------------------
  let disposed = false
  let environment: THREE.WebGLRenderTarget | undefined

  /**
   * Runs in small steps, and compiles shaders in the background. Compiling
   * them on first use would freeze the whole page.
   */
  async function start() {
    const models = loadModels(lifetime.signal)

    await renderer.compileAsync(scene, camera)
    if (disposed) return
    started = true
    visibility.observe(hero)

    const [headModel, armModel] = await models
    if (disposed) return
    const studio = createStudio()
    const pmrem = new THREE.PMREMGenerator(renderer)
    environment = pmrem.fromScene(studio, 0.02)
    scene.environment = environment.texture
    pmrem.dispose()
    disposeTree(studio)

    await nextTask()
    if (disposed) return
    mountHead(
      headModel.status === "fulfilled"
        ? prepareHead(headModel.value)
        : fallbackHead()
    )

    await nextTask()
    if (disposed) return
    mountArms(
      armModel.status === "fulfilled"
        ? prepareArms(armModel.value)
        : fallbackArms()
    )

    await renderer.compileAsync(robot, camera, scene)
    if (disposed) return
    robot.scale.setScalar(0.001)
    robot.visible = true
    loader.classList.add("hide")
  }

  layout()
  resize.observe(hero)
  start().catch((error) => {
    if (disposed) return
    console.warn("3D robot stopped:", error)
    loader.classList.add("hide")
  })

  return () => {
    disposed = true
    setRunning(false)
    lifetime.abort()
    resize.disconnect()
    visibility.disconnect()
    disposeTree(scene)
    glowTex.dispose()
    irisTex.dispose()
    environment?.dispose()
    renderer.dispose()
    canvas.remove()
  }
}
