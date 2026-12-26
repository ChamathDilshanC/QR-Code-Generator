import { Download, ExternalLink } from "lucide-react"
import { useMemo } from "react"
import { Link, useLocation } from "react-router"
import { SiteHeader } from "@/components/site-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { qrBlob, qrSvgUrl, saveFile } from "@/lib/qr"
import { readShareLink } from "@/lib/share"
import { cn } from "@/lib/utils"

/** Shows a code that someone shared as a link. */
export default function SharePage() {
  const { hash } = useLocation()
  const spec = useMemo(() => readShareLink(hash), [hash])

  return (
    <div className="flex min-h-svh flex-col bg-muted">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border bg-card p-6 text-center shadow-sm">
          {spec ? (
            <>
              <h1 className="text-xl font-semibold text-balance">
                Someone shared a QR code with you
              </h1>
              <img
                src={qrSvgUrl(spec)}
                alt="Shared QR code"
                className="w-full rounded-xl border"
              />
              <div>
                <p className="text-sm text-muted-foreground">It contains</p>
                {/^https?:\/\//i.test(spec.data) ? (
                  <a
                    href={spec.data}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium break-all underline underline-offset-4"
                  >
                    {spec.data}
                    <ExternalLink
                      className="ms-1.5 inline size-4"
                      aria-hidden
                    />
                  </a>
                ) : (
                  <p className="max-h-40 overflow-y-auto font-medium wrap-anywhere whitespace-pre-wrap">
                    {spec.data}
                  </p>
                )}
              </div>
              <Button
                size="lg"
                onClick={async () => saveFile(await qrBlob(spec), "qr-code.png")}
              >
                <Download data-icon="inline-start" />
                Download PNG
              </Button>
            </>
          ) : (
            <>
              <h1 className="text-xl font-semibold">This link does not work</h1>
              <p className="text-muted-foreground">
                Part of it may be missing. Ask for the link again.
              </p>
            </>
          )}
          <Link
            to="/create"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            Create your own QR code
          </Link>
        </div>
      </main>
    </div>
  )
}
