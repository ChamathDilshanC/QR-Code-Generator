import { Copy, Link2, Mail, Share2 } from "lucide-react"
import { type ReactElement, useEffect, useMemo, useState } from "react"
import { FaTelegram, FaWhatsapp, FaXTwitter } from "react-icons/fa6"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { copyPng, qrBlob, type QrSpec, qrSvgUrl } from "@/lib/qr"
import { isWifi, shareLink, shareTargets } from "@/lib/share"
import { toast } from "@/lib/toast"

const APPS = [
  { id: "whatsapp", name: "WhatsApp", icon: FaWhatsapp, color: "#128c4b" },
  { id: "telegram", name: "Telegram", icon: FaTelegram, color: "#1d87c0" },
  { id: "x", name: "X", icon: FaXTwitter, color: "#000000" },
  { id: "email", name: "Email", icon: Mail, color: "#cc4c08" },
] as const

function ShareOptions({ spec, name }: { spec: QrSpec; name: string }) {
  const [file, setFile] = useState<File | null>(null)
  const link = useMemo(() => shareLink(spec), [spec])
  const image = useMemo(() => qrSvgUrl(spec), [spec])

  // Made ahead of the click: Safari only shares files that are ready.
  useEffect(() => {
    let current = true
    qrBlob(spec)
      .then((blob) => {
        if (current) {
          setFile(new File([blob], `${name}.png`, { type: "image/png" }))
        }
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [spec, name])

  const canShareFile =
    file !== null && Boolean(navigator.canShare?.({ files: [file] }))

  const shareFile = async () => {
    if (!file) return
    try {
      await navigator.share({ files: [file] })
    } catch (cause) {
      // Closing the share menu is not a failure.
      if (cause instanceof DOMException && cause.name === "AbortError") return
      toast.error("Could not open the share menu", {
        description: "Copy the image instead.",
      })
    }
  }

  const copyImage = async () => {
    try {
      await copyPng(qrBlob(spec))
      toast.success("Image copied")
    } catch {
      toast.error("Copy failed", {
        description: "Your browser blocked image copying.",
      })
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link!)
      toast.success("Link copied")
    } catch {
      toast.error("Copy failed", {
        description: "Select the link and copy it yourself.",
      })
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <img
        src={image}
        alt="Your QR code"
        className="mx-auto w-40 rounded-xl border"
      />
      <div className="flex flex-col gap-3 sm:flex-row">
        {canShareFile && (
          <Button size="lg" className="sm:flex-1" onClick={shareFile}>
            <Share2 data-icon="inline-start" />
            Share image
          </Button>
        )}
        <Button
          size="lg"
          variant="outline"
          className="sm:flex-1"
          onClick={copyImage}
        >
          <Copy data-icon="inline-start" />
          Copy image
        </Button>
      </div>

      {link ? (
        <>
          <ul className="grid grid-cols-4 gap-1">
            {APPS.map(({ id, name: app, icon: Icon, color }) => (
              <li key={id}>
                <a
                  href={shareTargets(link)[id]}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center gap-1.5 rounded-lg py-2 text-xs outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span
                    className="flex size-10 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: color }}
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {app}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Input
              readOnly
              value={link}
              aria-label="Link to this QR code"
              onFocus={(event) => event.target.select()}
              className="min-w-0 flex-1"
            />
            <Button variant="outline" size="lg" onClick={copyLink}>
              <Link2 data-icon="inline-start" />
              Copy link
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Apps get a link that opens this code. Anyone with the link can read
            what the code contains.
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {isWifi(spec.data)
            ? "This code contains your WiFi password, so it can only be shared as an image."
            : "This code holds too much text for a link, so it can only be shared as an image."}
        </p>
      )}
    </div>
  )
}

/** Opens the ways to send a code to someone. */
export function ShareDialog({
  spec,
  name,
  trigger,
}: {
  spec: QrSpec | null
  /** File name without its extension. */
  name: string
  trigger: ReactElement
}) {
  return (
    <Dialog>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share QR code</DialogTitle>
          <DialogDescription>
            Send the image, or a link that opens it.
          </DialogDescription>
        </DialogHeader>
        {spec && <ShareOptions spec={spec} name={name} />}
      </DialogContent>
    </Dialog>
  )
}
