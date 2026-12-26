import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"
import {
  addRim,
  ARM_RIM,
  ARM_TINT,
  glossyMaterial,
  HEAD_RIM,
  HEAD_TINT,
  matteMaterial,
} from "./robot-materials"

const HEAD_GLB =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261018_172206_0181329a-86e2-41c9-8ab8-c496f29aaa53.glb"
const ARM_GLB =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261018_172137_cd6086ec-07ef-44dc-bd15-95a450ddaa8c.glb"

/**
 * Streams a GLB and stops as soon as its geometry has arrived. The files end
 * with textures this design does not use: 12 of their 14 MB.
 */
async function fetchGeometry(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok || !response.body) {
    throw new Error(`Model request failed with status ${response.status}`)
  }
  const reader = response.body.getReader()
  let bytes = new Uint8Array(0)
  const readUntil = async (length: number) => {
    while (bytes.length < length) {
      const { done, value } = await reader.read()
      if (done) throw new Error("The model file ended early")
      const joined = new Uint8Array(bytes.length + value.length)
      joined.set(bytes)
      joined.set(value, bytes.length)
      bytes = joined
    }
  }

  // GLB layout: header (12), chunk header (8), JSON, chunk header (8), binary.
  await readUntil(20)
  const jsonEnd = 20 + new DataView(bytes.buffer).getUint32(12, true)
  await readUntil(jsonEnd)
  const json: {
    images?: { bufferView?: number }[]
    bufferViews: { byteOffset?: number; byteLength: number }[]
  } = JSON.parse(new TextDecoder().decode(bytes.subarray(20, jsonEnd)))
  const images = new Set(json.images?.map((image) => image.bufferView))
  const ends = json.bufferViews
    .filter((_, index) => !images.has(index))
    .map((view) => (view.byteOffset ?? 0) + view.byteLength)
  await readUntil(jsonEnd + 8 + Math.max(...ends))
  reader.cancel().catch(() => {})
  return bytes.buffer
}

const gltfLoader = new GLTFLoader().register(() => ({
  name: "geometry-only",
  // The scene assigns its own materials; this keeps textures from loading.
  loadMaterial: () => Promise.resolve(new THREE.MeshBasicMaterial()),
}))

async function loadModel(url: string, signal: AbortSignal) {
  const data = await fetchGeometry(url, signal)
  return (await gltfLoader.parseAsync(data, "")).scene
}

export const loadModels = (signal: AbortSignal) =>
  Promise.allSettled([loadModel(HEAD_GLB, signal), loadModel(ARM_GLB, signal)])

/** Lists meshes up front, because adding children while traversing recurses. */
export function collectMeshes(root: THREE.Object3D) {
  const meshes: THREE.Mesh[] = []
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) meshes.push(object)
  })
  return meshes
}

/** Evens out the small dents of a generated mesh, then its normals. */
function relax(geometry: THREE.BufferGeometry) {
  const index = geometry.getIndex()!.array
  const average = (name: "position" | "normal", rounds: number) => {
    const values = geometry.getAttribute(name).array
    const sum = new Float32Array(values.length)
    const weight = new Float32Array(values.length / 3)
    for (let round = 0; round < rounds; round++) {
      sum.fill(0)
      weight.fill(0)
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i]
        const b = index[i + 1]
        const c = index[i + 2]
        for (let axis = 0; axis < 3; axis++) {
          const total =
            values[a * 3 + axis] + values[b * 3 + axis] + values[c * 3 + axis]
          sum[a * 3 + axis] += total
          sum[b * 3 + axis] += total
          sum[c * 3 + axis] += total
        }
        weight[a] += 3
        weight[b] += 3
        weight[c] += 3
      }
      for (let i = 0; i < weight.length; i++) {
        if (weight[i] === 0) continue
        for (let axis = 0; axis < 3; axis++) {
          values[i * 3 + axis] = sum[i * 3 + axis] / weight[i]
        }
      }
    }
  }
  average("position", 6)
  geometry.computeVertexNormals()
  average("normal", 12)
  geometry.normalizeNormals()
}

function measure(root: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(root)
  return {
    box,
    size: box.getSize(new THREE.Vector3()),
    centre: box.getCenter(new THREE.Vector3()),
  }
}

/** Scales the head to a sphere of radius 1 around the origin. */
export function prepareHead(root: THREE.Object3D) {
  root.scale.multiplyScalar(2 / measure(root).size.z)
  const { box, centre } = measure(root)
  root.position.set(-centre.x, -(box.min.y + 1), -centre.z)
  for (const mesh of collectMeshes(root)) {
    mesh.material = glossyMaterial(HEAD_TINT)
    addRim(mesh, HEAD_RIM)
  }
  return root
}

/** Smooths, scales and centres the arm; returns it with an identical twin. */
export function prepareArms(root: THREE.Object3D) {
  for (const mesh of collectMeshes(root)) {
    const geometry = mesh.geometry.clone()
    for (const name of ["normal", "uv", "uv1", "tangent", "color"]) {
      geometry.deleteAttribute(name)
    }
    mesh.geometry = mergeVertices(geometry, 1e-3)
    relax(mesh.geometry)
    mesh.material = matteMaterial(ARM_TINT)
    addRim(mesh, ARM_RIM)
  }
  // Copied first: scaling and centring must happen exactly once per arm.
  return [root, root.clone(true)].map((arm) => {
    arm.scale.multiplyScalar(0.78 / measure(arm).size.y)
    arm.position.sub(measure(arm).centre)
    return new THREE.Group().add(arm)
  })
}

/** Simple head for when the model cannot be loaded. */
export function fallbackHead() {
  const root = new THREE.Group()
  const add = (geometry: THREE.BufferGeometry, x = 0, y = 0) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshPhysicalMaterial({
        color: "#2c2c35",
        roughness: 0.26,
        clearcoat: 1,
      })
    )
    mesh.position.set(x, y, 0)
    addRim(mesh, HEAD_RIM)
    root.add(mesh)
    return mesh
  }
  add(new THREE.SphereGeometry(1, 96, 64))
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 48), side, 0).rotation.z =
      Math.PI / 2
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 16), side * 0.45, 1.02)
  }
  return root
}

export function fallbackArms() {
  return [0, 1].map(() => {
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 0.42, 16, 32),
      new THREE.MeshPhysicalMaterial({ color: "#1b1b21", roughness: 0.48 })
    )
    addRim(mesh, ARM_RIM)
    return new THREE.Group().add(mesh)
  })
}

export function roundedRect(w: number, h: number, r: number, cy: number) {
  const x = -w / 2
  const y = cy - h / 2
  return new THREE.Shape()
    .moveTo(x + r, y)
    .lineTo(x + w - r, y)
    .absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
    .lineTo(x + w, y + h - r)
    .absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
    .lineTo(x + r, y + h)
    .absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
    .lineTo(x, y + r)
    .absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
}

/** Tessellates a flat shape and wraps it onto a sphere of the given radius. */
export function wrapOnSphere(shape: THREE.Shape, radius: number) {
  const flat = new THREE.ShapeGeometry(shape, 48).toNonIndexed()
  const source = flat.getAttribute("position")
  let points = new Float32Array(source.count * 2)
  for (let i = 0; i < source.count; i++) {
    points[i * 2] = source.getX(i)
    points[i * 2 + 1] = source.getY(i)
  }

  // Each round splits every triangle into four at the middle of its edges.
  for (let round = 0; round < 3; round++) {
    const next = new Float32Array(points.length * 4)
    for (let i = 0; i < points.length; i += 6) {
      for (let axis = 0; axis < 2; axis++) {
        const at = i * 4 + axis
        const a = points[i + axis]
        const b = points[i + 2 + axis]
        const c = points[i + 4 + axis]
        const ab = (a + b) / 2
        const bc = (b + c) / 2
        const ca = (c + a) / 2
        next[at] = a
        next[at + 2] = ab
        next[at + 4] = ca
        next[at + 6] = ab
        next[at + 8] = b
        next[at + 10] = bc
        next[at + 12] = ca
        next[at + 14] = bc
        next[at + 16] = c
        next[at + 18] = ab
        next[at + 20] = bc
        next[at + 22] = ca
      }
    }
    points = next
  }

  const count = points.length / 2
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const x = points[i * 2]
    const y = points[i * 2 + 1]
    const z = Math.sqrt(Math.max(radius * radius - x * x - y * y, 0))
    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z
    normals[i * 3] = x / radius
    normals[i * 3 + 1] = y / radius
    normals[i * 3 + 2] = z / radius
  }
  return new THREE.BufferGeometry()
    .setAttribute("position", new THREE.BufferAttribute(positions, 3))
    .setAttribute("normal", new THREE.BufferAttribute(normals, 3))
}
