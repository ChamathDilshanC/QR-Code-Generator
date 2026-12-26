import * as THREE from "three"

export type Rim = { color: number; power: number; strength: number }

export const HEAD_TINT = "#4a4a56"
export const HEAD_RIM: Rim = { color: 0x8a5cff, power: 4.5, strength: 0.32 }
export const ARM_TINT = "#1d1d23"
export const ARM_RIM: Rim = { color: 0x8a5cff, power: 2.6, strength: 1.05 }

/** Gradient from the centre to the edge, used for glows and irises. */
export function radialTexture(stops: [number, string][], size = 256) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d")!
  const half = size / 2
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  for (const [offset, color] of stops) gradient.addColorStop(offset, color)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Dark studio with round softboxes, which give the shell its reflections. */
export function createStudio() {
  const studio = new THREE.Scene()
  studio.background = new THREE.Color("#030305")
  const softbox = (
    color: string,
    [w, h]: [number, number],
    position: [number, number, number],
    intensity: number
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 32, 16),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
      })
    )
    mesh.scale.set(w, h, 0.3)
    mesh.position.set(...position)
    mesh.lookAt(0, 0, 0)
    studio.add(mesh)
  }
  softbox("#ffffff", [5, 3.2], [-3, 4.5, 4], 3.2)
  softbox("#ffffff", [1.2, 6], [6, 0.5, 2], 1.1)
  softbox("#ffffff", [3, 1], [1.5, 5, -1], 0.8)
  softbox("#7c4dff", [4, 5], [-5, 0, -4], 1)
  softbox("#7c4dff", [4, 5], [5, 0, -4], 1)
  softbox("#5b30ff", [6, 3], [0, -5, 1], 0.35)
  return studio
}

export const glossyMaterial = (color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.1,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.9,
  })

export const matteMaterial = (color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0,
    roughness: 0.48,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.55,
  })

/** Light that only shows where the surface turns away from the camera. */
function rimMaterial({ color, power, strength }: Rim) {
  return new THREE.ShaderMaterial({
    uniforms: {
      color: { value: new THREE.Color(color) },
      power: { value: power },
      strength: { value: strength },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float power;
      uniform float strength;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float f = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), power);
        gl_FragColor = vec4(color * f * strength, f);
        #include <colorspace_fragment>
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}

/** Adds a shell that shares the mesh's geometry and draws the rim light. */
export function addRim(mesh: THREE.Mesh, rim: Rim) {
  const shell = new THREE.Mesh(mesh.geometry, rimMaterial(rim))
  shell.renderOrder = 2
  mesh.add(shell)
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
      object.geometry.dispose()
      object.material.dispose()
    }
  })
}
