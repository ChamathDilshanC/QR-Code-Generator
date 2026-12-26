import { GooeyToaster } from "goey-toast"
import { useState } from "react"
import { BasicQr } from "@/components/generator/basic-qr"
import { BulkQr } from "@/components/generator/bulk-qr"
import { SocialQr } from "@/components/generator/social-qr"
import { WifiQr } from "@/components/generator/wifi-qr"
import { Hero } from "@/components/hero/hero"
import { SiteNav } from "@/components/hero/site-nav"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TOOLS, type ToolId } from "@/lib/tools"

const PANELS = {
  basic: BasicQr,
  social: SocialQr,
  wifi: WifiQr,
  bulk: BulkQr,
}

function App() {
  const [tool, setTool] = useState<ToolId>("basic")
  // Panels mount when first opened, then stay so switching keeps what was typed.
  const [opened, setOpened] = useState<ToolId[]>(["basic"])
  const openTool = (id: ToolId) => {
    setTool(id)
    setOpened((ids) => (ids.includes(id) ? ids : [...ids, id]))
  }

  return (
    <>
      <SiteNav onSelect={openTool} />
      <main>
        <Hero />
        <section
          id="generator"
          aria-labelledby="generator-title"
          className="mx-auto max-w-[1344px] scroll-mt-[62px] px-4 py-16 min-[481px]:px-6 min-[861px]:px-10 min-[1101px]:px-17 lg:py-24"
        >
          <h2
            id="generator-title"
            className="text-3xl font-bold tracking-tight text-balance sm:text-4xl"
          >
            Create your QR code
          </h2>
          <p className="mt-3 max-w-xl text-lg text-pretty text-muted-foreground">
            Pick a type, fill in the details and download your PNG.
          </p>

          <Tabs
            value={tool}
            onValueChange={(value) => openTool(value as ToolId)}
            className="mt-8 gap-6"
          >
            <TabsList className="h-11! max-sm:w-full">
              {TOOLS.map(({ id, name, icon: Icon }) => (
                <TabsTrigger key={id} value={id} className="sm:px-5">
                  <Icon className="max-sm:hidden" aria-hidden />
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
            {TOOLS.map(({ id }) => {
              const Panel = PANELS[id]
              return (
                <TabsContent key={id} value={id} keepMounted>
                  {opened.includes(id) && <Panel />}
                </TabsContent>
              )
            })}
          </Tabs>
        </section>
      </main>
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Chamath Dilshan
      </footer>
      <GooeyToaster
        position="bottom-right"
        theme="dark"
        sound={false}
        showTimestamp={false}
      />
    </>
  )
}

export default App
