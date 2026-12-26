import { useCallback, useEffect, useRef, useState } from "react"
import { useQrScene } from "@/hooks/use-qr-scene"
import {
  copyPng,
  drawQr,
  type PreparedQr,
  prepareQr,
  qrBlob,
  qrErrorMessage,
  qrSvg,
  type QrSpec,
  saveFile,
} from "@/lib/qr"
import type { Shape } from "@/lib/qr-shapes"
import { toast } from "@/lib/toast"

const LIVE_DELAY = 300
const LIVE_DURATION = 450
const GENERATE_DURATION = 1200

/** How a generated code appears: from a 3D shape, or flat. */
export type QrAnimation = Shape | "flat"
export type QrFormat = "png" | "svg"
type Status = "waiting" | "generating" | "ready" | "error"

const noMotion = () =>
  document.hidden ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Draws `spec` on a canvas. Edits are drawn live after a short pause;
 * `generate` plays the full animation with a progress toast.
 */
export function useQrCode(
  spec: QrSpec | null,
  name: string,
  animation: QrAnimation
) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const prepared = useRef<PreparedQr>(undefined)
  const run = useRef(0)
  const liveTimer = useRef<number>(undefined)
  const [status, setStatus] = useState<Status>("waiting")
  const [error, setError] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const scene = useQrScene()
  const { play, hide, toggle } = scene

  const draw = useCallback(async (
    next: QrSpec,
    duration: number,
    look: QrAnimation = "flat"
  ) => {
    const id = ++run.current
    try {
      const qr = await prepareQr(next)
      const canvas = canvasRef.current
      if (id !== run.current || !canvas) return
      prepared.current = qr
      setStatus("generating")
      const still = noMotion()
      const played = !still && look !== "flat" && (await play(qr, look))
      if (id !== run.current) return
      if (!still && !played) {
        let elapsed = 0
        let previous = performance.now()
        await new Promise<void>((resolve) => {
          const step = (now: number) => {
            // Capped, so a slow frame delays the build-up and never skips it.
            elapsed += Math.min(Math.max(now - previous, 0), 50)
            previous = now
            const progress = elapsed / duration
            if (id !== run.current || progress >= 1) return resolve()
            drawQr(canvas, qr, progress)
            requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        })
      }
      if (id !== run.current) return
      drawQr(canvas, qr)
      hide()
      setStatus("ready")
    } catch (cause) {
      if (id === run.current) {
        setError(qrErrorMessage(cause))
        setStatus("error")
      }
      throw cause
    }
  }, [play, hide])

  useEffect(() => {
    if (!spec) return
    const stop = () => {
      window.clearTimeout(liveTimer.current)
      run.current++
      hide()
    }
    liveTimer.current = window.setTimeout(() => {
      // Shown next to the preview; a toast per keystroke would be noise.
      draw(spec, LIVE_DURATION).catch(() => {})
    }, LIVE_DELAY)
    return stop
  }, [spec, draw, hide])

  const generate = useCallback(() => {
    if (!spec) return
    window.clearTimeout(liveTimer.current)
    setIsGenerating(true)
    const task = draw(spec, GENERATE_DURATION, animation).finally(() =>
      setIsGenerating(false)
    )
    toast.promise(task, {
      loading: "Generating QR code",
      success: "QR code ready",
      error: "Could not generate QR code",
      description: {
        success: "Download it or copy it to your clipboard.",
        error: qrErrorMessage,
      },
    })
  }, [spec, draw, animation])

  /** Shows an animation without the toast, for trying them out. */
  const replay = useCallback(
    (look: QrAnimation) => {
      if (!spec) return
      window.clearTimeout(liveTimer.current)
      draw(spec, GENERATE_DURATION, look).catch(() => {})
    },
    [spec, draw]
  )

  const toggleShape = useCallback(() => {
    if (prepared.current && animation !== "flat") {
      toggle(prepared.current, animation)
    }
  }, [animation, toggle])

  const download = useCallback(async (format: QrFormat) => {
    if (!spec) return
    const fileName = `${name}.${format}`
    try {
      const file =
        format === "svg"
          ? new Blob([qrSvg(spec)], { type: "image/svg+xml" })
          : await qrBlob(spec)
      saveFile(file, fileName)
      toast.success("Download started", { description: fileName })
    } catch (cause) {
      toast.error("Download failed", {
        description: qrErrorMessage(cause),
      })
    }
  }, [spec, name])

  const copy = useCallback(async () => {
    if (!spec) return
    try {
      await copyPng(qrBlob(spec))
      toast.success("Copied to clipboard")
    } catch {
      toast.error("Copy failed", {
        description:
          "Your browser blocked image copying. Download the PNG instead.",
      })
    }
  }, [spec])

  return {
    canvasRef,
    sceneRef: scene.canvasRef,
    isSceneSupported: scene.isSupported,
    isSceneVisible: scene.isVisible,
    isShapeOpen: scene.isOpen,
    status: spec ? status : ("waiting" as const),
    error,
    isGenerating,
    generate,
    replay,
    toggleShape,
    download,
    copy,
  }
}
