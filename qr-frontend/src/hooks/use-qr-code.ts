import { useCallback, useEffect, useRef, useState } from "react"
import {
  copyPng,
  drawQr,
  prepareQr,
  qrBlob,
  qrErrorMessage,
  type QrSpec,
  saveFile,
} from "@/lib/qr"
import { toast } from "@/lib/toast"

const LIVE_DELAY = 300
const LIVE_DURATION = 450
const GENERATE_DURATION = 1200

type Status = "waiting" | "generating" | "ready" | "error"

const noMotion = () =>
  document.hidden ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Draws `spec` on a canvas. Edits are drawn live after a short pause;
 * `generate` replays the full build-up with a progress toast.
 */
export function useQrCode(spec: QrSpec | null, fileName: string) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const run = useRef(0)
  const liveTimer = useRef<number>(undefined)
  const [status, setStatus] = useState<Status>("waiting")
  const [error, setError] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)

  const draw = useCallback(async (next: QrSpec, duration: number) => {
    const id = ++run.current
    try {
      const qr = await prepareQr(next)
      const canvas = canvasRef.current
      if (id !== run.current || !canvas) return
      setStatus("generating")
      if (!noMotion()) {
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
      setStatus("ready")
    } catch (cause) {
      if (id === run.current) {
        setError(qrErrorMessage(cause))
        setStatus("error")
      }
      throw cause
    }
  }, [])

  useEffect(() => {
    if (!spec) return
    const stop = () => {
      window.clearTimeout(liveTimer.current)
      run.current++
    }
    liveTimer.current = window.setTimeout(() => {
      // Shown next to the preview; a toast per keystroke would be noise.
      draw(spec, LIVE_DURATION).catch(() => {})
    }, LIVE_DELAY)
    return stop
  }, [spec, draw])

  const generate = useCallback(() => {
    if (!spec) return
    window.clearTimeout(liveTimer.current)
    setIsGenerating(true)
    const task = draw(spec, GENERATE_DURATION).finally(() =>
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
  }, [spec, draw])

  const download = useCallback(async () => {
    if (!spec) return
    try {
      saveFile(await qrBlob(spec), fileName)
      toast.success("Download started", { description: fileName })
    } catch (cause) {
      toast.error("Download failed", {
        description: qrErrorMessage(cause),
      })
    }
  }, [spec, fileName])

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
    status: spec ? status : ("waiting" as const),
    error,
    isGenerating,
    generate,
    download,
    copy,
  }
}
