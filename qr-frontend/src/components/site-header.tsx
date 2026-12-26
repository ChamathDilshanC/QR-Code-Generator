import { QrCode } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b bg-card">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-brand text-white">
            <QrCode className="size-5" aria-hidden />
          </span>
          QR Generator
        </Link>
        {children}
      </div>
    </header>
  )
}
