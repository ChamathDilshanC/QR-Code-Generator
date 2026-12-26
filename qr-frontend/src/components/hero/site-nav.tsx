import { useState } from "react"
import { TOOLS, type ToolId } from "@/lib/tools"

export function SiteNav({ onSelect }: { onSelect: (tool: ToolId) => void }) {
  const [open, setOpen] = useState(false)

  const links = TOOLS.map((tool) => (
    <a
      key={tool.id}
      href="#generator"
      onClick={() => {
        onSelect(tool.id)
        setOpen(false)
      }}
    >
      {tool.name}
    </a>
  ))

  return (
    <header className={open ? "nav open" : "nav"}>
      <div className="nav-inner">
        <a className="brand" href="#top">
          <span className="brand-orb" />
          QR Generator
        </a>
        <div className="nav-right">
          <nav className="nav-links" aria-label="QR code types">
            {links}
          </nav>
          <a className="btn-open" href="#generator">
            Create QR
          </a>
          <button
            type="button"
            className="menu-btn"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <span />
          </button>
        </div>
        <div className="mobile-panel">{links}</div>
      </div>
    </header>
  )
}
