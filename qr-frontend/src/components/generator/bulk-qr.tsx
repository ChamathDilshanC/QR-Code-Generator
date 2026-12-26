import {
  Copy,
  Download,
  FileDown,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { type ChangeEvent, useCallback, useEffect, useRef, useState } from "react"
import { Swatches } from "@/components/generator/form-parts"
import { ShareDialog } from "@/components/generator/share-dialog"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { readQrRows, SAMPLE_CSV } from "@/lib/csv"
import {
  CLASSIC_STYLE,
  copyPng,
  fileSlug,
  qrBlob,
  type QrSpec,
  renderQr,
  saveFile,
} from "@/lib/qr"
import { toast } from "@/lib/toast"

interface Item {
  id: string
  label: string
  data: string
  color: string
}

interface Result {
  item: Item
  spec: QrSpec
  /** Null when the data does not fit in a QR code. */
  url: string | null
}

const COLORS = [
  { value: "#000000", name: "Black" },
  { value: "#2563eb", name: "Blue" },
  { value: "#059669", name: "Green" },
  { value: "#7c3aed", name: "Violet" },
  { value: "#dc2626", name: "Red" },
]

const createItem = (label: string, data = "", color = "#000000"): Item => ({
  id: crypto.randomUUID(),
  label,
  data,
  color,
})

const toSpec = (item: Item): QrSpec => ({
  ...CLASSIC_STYLE,
  data: item.data,
  dark: item.color,
  size: 600,
  level: "M",
})

const fileName = (item: Item) => `${fileSlug(item.label)}-qrcode.png`

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const plural = (count: number) => `${count} QR code${count === 1 ? "" : "s"}`

export function BulkQr() {
  const [items, setItems] = useState<Item[]>(() => [
    createItem("GitHub", "https://github.com"),
    createItem("Tailwind CSS", "https://tailwindcss.com", "#2563eb"),
  ])
  const [results, setResults] = useState<Result[]>([])
  const [progress, setProgress] = useState<number | null>(null)
  const [preview, setPreview] = useState<Result | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const run = useRef(0)
  const liveTimer = useRef<number>(undefined)
  const fileInput = useRef<HTMLInputElement>(null)
  const readyCount = items.filter((item) => item.data.trim()).length
  const made = results.filter((result) => result.url)

  /** Resolves to null when a newer run replaced this one. */
  const build = useCallback(
    async (source: Item[], onProgress?: (percent: number) => void) => {
      const id = ++run.current
      const valid = source.filter((item) => item.data.trim())
      const next: Result[] = []
      for (const item of valid) {
        const spec = toSpec(item)
        let url: string | null = null
        try {
          url = (await renderQr(spec)).toDataURL("image/png")
        } catch {
          // Reported on the item's own card so the others still finish.
        }
        next.push({ item, spec, url })
        if (onProgress) {
          onProgress((next.length / valid.length) * 100)
          // Keeps the bar readable for short lists and the page responsive.
          await pause(Math.min(100, 1500 / valid.length))
        } else if (next.length % 10 === 0) await pause(0)
        if (id !== run.current) return null
      }
      setResults(next)
      return next
    },
    []
  )

  useEffect(() => {
    const stop = () => {
      window.clearTimeout(liveTimer.current)
      run.current++
    }
    liveTimer.current = window.setTimeout(() => build(items), 500)
    return stop
  }, [items, build])

  const generateAll = () => {
    if (readyCount === 0) {
      toast.warning("Nothing to generate", {
        description: "Add content to at least one row.",
      })
      return
    }
    window.clearTimeout(liveTimer.current)
    setResults([])
    setProgress(0)
    const task = build(items, setProgress).finally(() => setProgress(null))
    toast.promise(task, {
      loading: `Generating ${plural(readyCount)}`,
      success: (list) =>
        list
          ? `${plural(list.filter((result) => result.url).length)} ready`
          : "List updated",
      error: "Could not generate QR codes",
      description: {
        success: (list) => {
          const failed = list?.filter((result) => !result.url).length ?? 0
          return failed > 0
            ? `${failed} had too much data and was skipped.`
            : "Download them one by one or all together."
        },
      },
    })
  }

  const update = (id: string, patch: Partial<Item>) =>
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )

  const clear = () => {
    const previous = items
    setItems([createItem("QR Code 1")])
    toast.info("List cleared", {
      action: { label: "Undo", onClick: () => setItems(previous) },
    })
  }

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    // Windows reports CSV files as Excel types, so check the extension.
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Not a CSV file", {
        description: "Choose a file that ends in .csv.",
      })
    } else {
      const rows = readQrRows(await file.text())
      if (!rows) {
        toast.error("No data column found", {
          description: "Name one column data, text or url.",
        })
      } else if (rows.length === 0) {
        toast.warning("The CSV has no rows with data")
      } else {
        setItems(
          rows.map((row, index) =>
            createItem(row.label, row.data, COLORS[index % COLORS.length].value)
          )
        )
        toast.success(`Imported ${plural(rows.length)}`)
      }
    }
    input.value = ""
  }

  const download = async (item: Item) => {
    saveFile(await qrBlob(toSpec(item)), fileName(item))
    toast.success("Download started", { description: fileName(item) })
  }

  const downloadAll = async () => {
    for (const { item } of made) {
      saveFile(await qrBlob(toSpec(item)), fileName(item))
      // Browsers drop downloads that start at the same moment.
      await pause(150)
    }
    toast.success(`Downloading ${plural(made.length)}`, {
      description: "Allow multiple downloads if your browser asks.",
    })
  }

  const copy = async (item: Item) => {
    try {
      await copyPng(qrBlob(toSpec(item)))
      toast.success("Copied to clipboard", { description: item.label })
    } catch {
      toast.error("Copy failed", {
        description:
          "Your browser blocked image copying. Download the PNG instead.",
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="overflow-visible rounded-none py-0 shadow-none ring-0">
        <CardHeader className="gap-4 px-0 md:flex md:items-start md:justify-between">
          <div className="grid gap-1.5">
            <CardTitle className="text-lg font-semibold">Bulk list</CardTitle>
            <CardDescription>
              Add rows by hand, or import a CSV with a data column and an
              optional label column.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2 md:shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                saveFile(
                  new Blob([SAMPLE_CSV], { type: "text/csv" }),
                  "qr-bulk-sample.csv"
                )
              }
            >
              <FileDown data-icon="inline-start" />
              Sample CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInput.current?.click()}
            >
              <Upload data-icon="inline-start" />
              Import CSV
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".csv"
              aria-label="Import CSV"
              onChange={upload}
              className="hidden"
            />
            {items.length > 1 && (
              <Button variant="destructive" size="sm" onClick={clear}>
                <Trash2 data-icon="inline-start" />
                Clear
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5 px-0">
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li
                key={item.id}
                className="grid items-end gap-4 py-5 first:pt-0 md:grid-cols-[minmax(0,2fr)_minmax(0,4fr)_auto_auto]"
              >
                <Field className="gap-2">
                  <FieldLabel htmlFor={`label-${item.id}`}>Label</FieldLabel>
                  <Input
                    id={`label-${item.id}`}
                    value={item.label}
                    onChange={(event) =>
                      update(item.id, { label: event.target.value })
                    }
                    placeholder="File name"
                  />
                </Field>
                <Field className="gap-2">
                  <FieldLabel htmlFor={`data-${item.id}`}>Content</FieldLabel>
                  <Input
                    id={`data-${item.id}`}
                    value={item.data}
                    onChange={(event) =>
                      update(item.id, { data: event.target.value })
                    }
                    placeholder="Link, text, email or phone number"
                  />
                </Field>
                <div className="flex items-center justify-between md:contents">
                  <div className="flex h-11 items-center">
                    <Swatches
                      colors={COLORS}
                      value={item.color}
                      onChange={(color) => update(item.id, { color })}
                      label={`Color for ${item.label || "row"}`}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:mb-1"
                    aria-label={`Remove ${item.label || "row"}`}
                    disabled={items.length === 1}
                    onClick={() =>
                      setItems(items.filter((other) => other.id !== item.id))
                    }
                  >
                    <X />
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {progress !== null && (
            <Progress value={progress}>
              <ProgressLabel>Generating</ProgressLabel>
              <ProgressValue />
            </Progress>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <Button
              variant="outline"
              size="lg"
              onClick={() =>
                setItems([...items, createItem(`QR Code ${items.length + 1}`)])
              }
            >
              <Plus data-icon="inline-start" />
              Add row
            </Button>
            <Button
              size="lg"
              disabled={progress !== null}
              onClick={generateAll}
            >
              {progress === null ? (
                <Sparkles data-icon="inline-start" />
              ) : (
                <Spinner data-icon="inline-start" />
              )}
              Generate {readyCount > 0 && plural(readyCount)}
            </Button>
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <section aria-labelledby="bulk-results">
          <div className="mb-4 flex min-h-9 items-center justify-between gap-4">
            <h3 id="bulk-results" className="text-lg font-semibold">
              {plural(made.length)}
            </h3>
            {made.length > 1 && (
              <Button variant="secondary" onClick={downloadAll}>
                <Download data-icon="inline-start" />
                Download all
              </Button>
            )}
          </div>
          <ul className="grid gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
            {results.map((result, index) => (
              <li
                key={result.item.id}
                className="animate-in duration-500 fill-mode-backwards fade-in zoom-in-95 motion-reduce:animate-none"
                style={{ animationDelay: `${Math.min(index, 11) * 50}ms` }}
              >
                <Card size="sm" className="h-full border shadow-none ring-0">
                  <CardContent className="flex h-full flex-col gap-3">
                    {result.url ? (
                      <button
                        type="button"
                        aria-label={`Enlarge ${result.item.label}`}
                        onClick={() => {
                          setPreview(result)
                          setPreviewOpen(true)
                        }}
                        className="cursor-zoom-in overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <img src={result.url} alt="" className="w-full" />
                      </button>
                    ) : (
                      <p className="flex aspect-square items-center justify-center rounded-lg bg-muted p-4 text-center text-sm text-destructive">
                        Too much data for one QR code
                      </p>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {result.item.label || "Untitled"}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {result.item.data}
                      </p>
                    </div>
                    <div className="mt-auto flex gap-2">
                      <Button
                        block
                        size="sm"
                        variant="secondary"
                        className="shrink"
                        disabled={!result.url}
                        onClick={() => download(result.item)}
                      >
                        <Download data-icon="inline-start" />
                        Download
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={`Copy ${result.item.label}`}
                        disabled={!result.url}
                        onClick={() => copy(result.item)}
                      >
                        <Copy />
                      </Button>
                      <ShareDialog
                        spec={result.spec}
                        name={`${fileSlug(result.item.label)}-qrcode`}
                        trigger={
                          <Button
                            size="icon-sm"
                            variant="secondary"
                            aria-label={`Share ${result.item.label}`}
                            disabled={!result.url}
                          >
                            <Share2 />
                          </Button>
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{preview?.item.label || "QR code"}</DialogTitle>
            <DialogDescription className="break-all">
              {preview?.item.data}
            </DialogDescription>
          </DialogHeader>
          {preview?.url && (
            <img
              src={preview.url}
              alt={`QR code for ${preview.item.label}`}
              className="mx-auto w-full max-w-80 rounded-xl"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
