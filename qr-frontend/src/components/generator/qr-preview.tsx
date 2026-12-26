import { Copy, Download, ExternalLink, QrCode, Share2, TriangleAlert } from "lucide-react"
import { useState } from "react"
import { LabeledSelect } from "@/components/generator/content-fields"
import { ShareDialog } from "@/components/generator/share-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { QrAnimation, QrFormat, useQrCode } from "@/hooks/use-qr-code"
import type { QrSpec } from "@/lib/qr"
import { cn } from "@/lib/utils"

const SIZES = [300, 600, 1000].map((size) => ({
  value: String(size),
  label: `${size} px`,
}))

const FORMATS = [
  { value: "png", label: "PNG" },
  { value: "svg", label: "SVG" },
]

const ANIMATIONS: { value: QrAnimation; label: string }[] = [
  { value: "tree", label: "Blossom tree" },
  { value: "heart", label: "Heart" },
  { value: "globe", label: "Globe" },
  { value: "flat", label: "Flat" },
]

export function QrPreview({
  qr,
  spec,
  name,
  size,
  onSize,
  animation,
  onAnimation,
  link,
  hint,
}: {
  qr: ReturnType<typeof useQrCode>
  spec: QrSpec | null
  /** File name without its extension. */
  name: string
  size: number
  onSize: (size: number) => void
  animation: QrAnimation
  onAnimation: (animation: QrAnimation) => void
  /** Address to check before printing. */
  link?: string
  /** What to do while there is no code yet. */
  hint: string
}) {
  const [format, setFormat] = useState<QrFormat>("png")
  const { canvasRef, status, error, isGenerating, download, copy } = qr
  const { sceneRef, isSceneSupported, isSceneVisible, isShapeOpen, toggleShape } = qr
  const visible = status === "ready" || status === "generating"
  const failed = status === "error"
  const canToggle =
    isSceneSupported && status === "ready" && animation !== "flat"
  const Icon = failed ? TriangleAlert : QrCode

  return (
    <section
      aria-labelledby="preview-title"
      className="border-t px-4 py-6 sm:px-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-t-0 lg:border-l 2xl:col-start-3 2xl:row-span-1"
    >
      <div className="mx-auto max-w-md lg:sticky lg:top-6">
        <h2 id="preview-title" className="mb-4 text-lg font-semibold">
          QR code preview
        </h2>
        <div className="dotted mb-5 rounded-xl border p-4">
          <div
            className={cn(
              "qr-frame relative mx-auto max-w-80 overflow-hidden rounded-xl border",
              !visible && "hidden"
            )}
            data-busy={(isGenerating && !isSceneVisible) || undefined}
          >
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="Generated QR code"
              className="block h-auto w-full"
            />
            <canvas
              ref={sceneRef}
              aria-hidden
              className={cn(
                "absolute inset-0 size-full transition-opacity duration-300",
                !isSceneVisible && "opacity-0"
              )}
            />
            {canToggle && (
              <button
                type="button"
                aria-label={isShapeOpen ? "Show the code" : `Show the ${animation}`}
                onClick={toggleShape}
                className="absolute inset-0 cursor-pointer rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
              />
            )}
          </div>
          {canToggle && (
            <p className="mx-auto mt-3 w-fit rounded-full bg-card px-3 py-0.5 text-center text-sm text-muted-foreground">
              {isShapeOpen
                ? "Tap to see the code"
                : `Tap the code to see the ${animation}`}
            </p>
          )}
          {!visible && (
            <div className="mx-auto flex aspect-square max-w-80 flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
              <Icon className="size-8" aria-hidden />
              <p role="status">{failed ? error : hint}</p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <span className="truncate">{link}</span>
              <ExternalLink className="size-4 shrink-0" aria-hidden />
            </a>
          )}
          <div className="grid grid-cols-2 gap-3">
            <LabeledSelect
              id="size"
              label="Size"
              value={String(size)}
              onChange={(value) => onSize(Number(value))}
              options={SIZES}
            />
            <LabeledSelect
              id="format"
              label="Format"
              value={format}
              onChange={(value) => setFormat(value as QrFormat)}
              options={FORMATS}
            />
            <div className="col-span-2">
              <LabeledSelect
                id="animation"
                label="Animation"
                value={animation}
                onChange={(value) => onAnimation(value as QrAnimation)}
                options={ANIMATIONS}
              />
            </div>
          </div>
          <Button
            type="submit"
            size="lg"
            disabled={isGenerating}
            className="font-semibold"
          >
            {isGenerating && <Spinner data-icon="inline-start" />}
            {isGenerating ? "Generating" : "Generate QR"}
          </Button>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1"
              disabled={!visible}
              onClick={() => download(format)}
            >
              <Download data-icon="inline-start" />
              Download
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1"
              disabled={!visible}
              onClick={copy}
            >
              <Copy data-icon="inline-start" />
              Copy
            </Button>
          </div>
          <ShareDialog
            spec={spec}
            name={name}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={!visible}
              >
                <Share2 data-icon="inline-start" />
                Share
              </Button>
            }
          />
        </div>
      </div>
    </section>
  )
}
