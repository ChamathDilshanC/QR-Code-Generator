import { GooeyToaster } from "goey-toast"
import { FileText, Grid3X3, Share2, Wifi } from "lucide-react"
import { useState } from "react"
import { Link, useSearchParams } from "react-router"
import "goey-toast/styles.css"
import { BulkQr } from "@/components/generator/bulk-qr"
import { Designer } from "@/components/generator/designer"
import { SiteHeader } from "@/components/site-header"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const TYPES = [
  { id: "text", name: "Link or text", icon: FileText },
  { id: "social", name: "Social", icon: Share2 },
  { id: "wifi", name: "WiFi", icon: Wifi },
  { id: "bulk", name: "Bulk", icon: Grid3X3 },
] as const

export default function CreatePage() {
  const [params, setParams] = useSearchParams()
  const type = TYPES.find(({ id }) => id === params.get("type"))?.id ?? "text"
  // Bulk mounts on first use, then both stay so switching keeps what was typed.
  const [bulkOpened, setBulkOpened] = useState(false)
  if (type === "bulk" && !bulkOpened) setBulkOpened(true)

  return (
    <div className="min-h-svh bg-muted">
      <SiteHeader>
        <nav aria-label="Breadcrumb" className="text-sm max-sm:hidden">
          <Link
            to="/"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Home
          </Link>
          <span className="mx-2 text-muted-foreground" aria-hidden>
            /
          </span>
          <span aria-current="page">Create QR code</span>
        </nav>
      </SiteHeader>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="rounded-2xl border bg-card shadow-sm">
          <h1 className="border-b px-4 py-4 text-xl font-semibold sm:px-6">
            Create QR code
          </h1>
          <div className="flex flex-col gap-5 p-4 sm:p-6">
            <div className="flex flex-col gap-3 rounded-xl bg-linear-to-r from-brand/5 to-brand/20 p-3 md:flex-row md:items-center md:justify-between md:ps-4">
              <h2 id="qr-type" className="font-medium">
                What type of QR code do you want to create?
              </h2>
              <ToggleGroup
                aria-labelledby="qr-type"
                value={[type]}
                onValueChange={([value]) =>
                  value && setParams({ type: value }, { replace: true })
                }
                className="grid grid-cols-2 max-md:w-full sm:grid-cols-4"
              >
                {TYPES.map(({ id, name, icon: Icon }) => (
                  <ToggleGroupItem
                    key={id}
                    value={id}
                    className="rounded-full bg-card aria-pressed:bg-foreground! aria-pressed:text-background!"
                  >
                    <Icon aria-hidden />
                    {name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <div hidden={type === "bulk"}>
              <Designer type={type === "bulk" ? null : type} />
            </div>
            {bulkOpened && (
              <div hidden={type !== "bulk"}>
                <BulkQr />
              </div>
            )}
          </div>
        </div>
      </main>
      <GooeyToaster
        position="bottom-right"
        theme="light"
        sound={false}
        showTimestamp={false}
      />
    </div>
  )
}
