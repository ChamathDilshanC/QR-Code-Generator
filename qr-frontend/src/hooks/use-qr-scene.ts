import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { PreparedQr } from "@/lib/qr"
import type { createQrScene } from "@/lib/qr-scene"
import type { Shape } from "@/lib/qr-shapes"

type QrScene = ReturnType<typeof createQrScene>

/** 3D layer above the flat code. Three.js loads when it is first needed. */
export function useQrScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Promise<QrScene | null>>(undefined)
  const latest = useRef(0)
  const [isVisible, setIsVisible] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [isSupported, setIsSupported] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )

  /** Resolves to null where 3D is not available. */
  const load = useCallback(() => {
    scene.current ??= import("@/lib/qr-scene")
      .then(({ createQrScene }) =>
        canvasRef.current ? createQrScene(canvasRef.current) : null
      )
      .catch(() => {
        setIsSupported(false)
        setIsOpen(false)
        return null
      })
    return scene.current
  }, [])

  useEffect(() => {
    // Fetched early, so the first animation starts without a wait.
    const timer = window.setTimeout(() => {
      import("@/lib/qr-scene").catch(() => {})
    }, 1000)
    return () => {
      window.clearTimeout(timer)
      scene.current?.then((current) => current?.dispose())
      scene.current = undefined
    }
  }, [])

  const hide = useCallback(() => {
    latest.current++
    scene.current?.then((current) => current?.stop())
    setIsVisible(false)
    setIsOpen(false)
  }, [])

  /** False when 3D is not available or something newer took over. */
  const run = useCallback(
    async (action: (current: QrScene) => Promise<boolean>) => {
      const id = ++latest.current
      const current = await load()
      if (!current || id !== latest.current) return false
      const task = action(current)
      setIsVisible(true)
      return (await task) && id === latest.current
    },
    [load]
  )

  const play = useCallback(
    (qr: PreparedQr, shape: Shape) => {
      setIsOpen(false)
      return run((current) => current.play(qr, shape))
    },
    [run]
  )

  const toggle = useCallback(
    async (qr: PreparedQr, shape: Shape) => {
      setIsOpen(!isOpen)
      if (!isOpen) {
        await run((current) => current.open(qr, shape))
      } else if (await run((current) => current.close())) hide()
    },
    [isOpen, run, hide]
  )

  return useMemo(
    () => ({ canvasRef, isSupported, isVisible, isOpen, play, toggle, hide }),
    [isSupported, isVisible, isOpen, play, toggle, hide]
  )
}
