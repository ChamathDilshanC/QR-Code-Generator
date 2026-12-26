import { useMemo } from "react"
import { qrSvgUrl, type QrStyle } from "@/lib/qr"
import { cn } from "@/lib/utils"

/** Small still picture of a style, not the user's own code. */
export function QrImage({
  style,
  data = "QR",
  alt = "",
  className,
}: {
  style: QrStyle
  data?: string
  alt?: string
  className?: string
}) {
  const src = useMemo(
    () => qrSvgUrl({ ...style, data, size: 400, level: "M" }),
    [style, data]
  )
  return <img src={src} alt={alt} className={cn("aspect-square", className)} />
}
