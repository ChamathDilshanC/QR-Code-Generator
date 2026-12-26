import { Link } from "react-router"
import { QrImage } from "@/components/qr-image"
import { SiteHeader } from "@/components/site-header"
import { buttonVariants } from "@/components/ui/button"
import { TEMPLATES } from "@/lib/templates"
import { cn } from "@/lib/utils"

const SAMPLES = ["Violet", "Classic", "Sunset"].map(
  (name) => TEMPLATES.find((template) => template.name === name)!
)

export function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-6xl">
          QR codes that look like your brand
        </h1>
        <p className="mt-5 max-w-lg text-lg text-pretty text-muted-foreground">
          Make codes for links, social profiles and WiFi. Free, and nothing
          leaves your browser.
        </p>
        <Link
          to="/create"
          className={cn(buttonVariants({ size: "xl" }), "mt-8 font-semibold")}
        >
          Create a QR code
        </Link>
        <div className="mt-14 flex items-center justify-center gap-3 sm:gap-6">
          {SAMPLES.map(({ name, style }, index) => (
            <QrImage
              key={name}
              style={style}
              data="https://qr-code-generator-3f464.web.app"
              alt={`Sample QR code in the ${name} style`}
              className={cn(
                "rounded-2xl border",
                index === 1 ? "w-28 shadow-lg sm:w-52" : "w-20 sm:w-40"
              )}
            />
          ))}
        </div>
      </main>
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Chamath Dilshan
      </footer>
    </div>
  )
}
