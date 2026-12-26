import { Copy, Download, type LucideIcon, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import type { useQrCode } from "@/hooks/use-qr-code"
import { cn } from "@/lib/utils"

const STATUS_LABEL = {
  waiting: "Waiting",
  generating: "Generating",
  ready: "Ready",
  error: "Error",
}

export function QrPreview({
  qr,
  emptyIcon: EmptyIcon,
  emptyTitle,
  emptyDescription,
  children,
}: {
  qr: ReturnType<typeof useQrCode>
  emptyIcon: LucideIcon
  emptyTitle: string
  emptyDescription: string
  /** Details shown under the code once it is ready. */
  children?: ReactNode
}) {
  const { canvasRef, status, error, download, copy } = qr
  const visible = status === "ready" || status === "generating"

  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader>
        <CardTitle>Preview</CardTitle>
        <CardAction
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <span
            className={cn(
              "size-2 rounded-full bg-muted-foreground/50",
              status === "generating" && "animate-pulse bg-primary",
              status === "ready" && "bg-emerald-400",
              status === "error" && "bg-destructive"
            )}
          />
          {STATUS_LABEL[status]}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex min-h-80 items-center justify-center rounded-xl bg-background/60 p-6 sm:min-h-96">
          <div
            className={cn(
              "qr-frame relative w-full max-w-80 overflow-hidden rounded-xl",
              !visible && "hidden"
            )}
            data-busy={qr.isGenerating || undefined}
          >
            <canvas
              ref={canvasRef}
              role="img"
              aria-label="Generated QR code"
              className="block h-auto w-full"
            />
          </div>
          {!visible && (
            <Empty className="p-0">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  {status === "error" ? <TriangleAlert /> : <EmptyIcon />}
                </EmptyMedia>
                <EmptyTitle>
                  {status === "error" ? "Could not generate" : emptyTitle}
                </EmptyTitle>
                <EmptyDescription>
                  {status === "error" ? error : emptyDescription}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
        {visible && children}
        <div className="grid grid-cols-2 gap-3">
          <Button block size="lg" disabled={!visible} onClick={download}>
            <Download data-icon="inline-start" />
            Download
          </Button>
          <Button
            block
            size="lg"
            variant="secondary"
            disabled={!visible}
            onClick={copy}
          >
            <Copy data-icon="inline-start" />
            Copy
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
