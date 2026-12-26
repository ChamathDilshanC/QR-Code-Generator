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
    <div className="flex min-h-svh flex-col bg-card">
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

      <main className="flex flex-1 flex-col">
        <div className="flex flex-col gap-3 border-b bg-linear-to-r from-brand/5 to-brand/20 px-4 py-4 sm:px-8 md:flex-row md:items-center md:justify-between">
          <h1 id="qr-type" className="text-lg font-medium">
            What type of QR code do you want to create?
          </h1>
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

        <div hidden={type === "bulk"} className="flex flex-1 flex-col">
          <Designer type={type === "bulk" ? null : type} />
        </div>
        {bulkOpened && (
          <div hidden={type !== "bulk"} className="px-4 py-6 sm:px-8">
            <BulkQr />
          </div>
        )}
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
