import { QrCode, RotateCcw, TriangleAlert } from "lucide-react"
import { useMemo, useState } from "react"
import { ColorField, ToolLayout } from "@/components/generator/form-parts"
import { QrPreview } from "@/components/generator/qr-preview"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useQrCode } from "@/hooks/use-qr-code"
import {
  colorWarning,
  type ErrorLevel,
  isHexColor,
  type QrSpec,
} from "@/lib/qr"
import { toast } from "@/lib/toast"

const LEVELS: { value: ErrorLevel; label: string; hint: string }[] = [
  { value: "L", label: "Low", hint: "Recovers about 7% damage. Simplest pattern." },
  { value: "M", label: "Medium", hint: "Recovers about 15% damage. Recommended." },
  { value: "Q", label: "Quartile", hint: "Recovers about 25% damage. Good for print." },
  { value: "H", label: "High", hint: "Recovers about 30% damage. Most robust." },
]

const PATTERN_COLORS = [
  { value: "#000000", name: "Black" },
  { value: "#374151", name: "Slate" },
  { value: "#2563eb", name: "Blue" },
  { value: "#0891b2", name: "Cyan" },
  { value: "#059669", name: "Green" },
  { value: "#7c3aed", name: "Violet" },
  { value: "#be185d", name: "Pink" },
  { value: "#dc2626", name: "Red" },
]

const BACKGROUND_COLORS = [
  { value: "#ffffff", name: "White" },
  { value: "#f1f5f9", name: "Mist" },
  { value: "#ede9fe", name: "Lavender" },
  { value: "#fef3c7", name: "Cream" },
  { value: "#1e293b", name: "Navy" },
  { value: "#000000", name: "Black" },
]

const DEFAULTS = {
  dark: "#000000",
  light: "#ffffff",
  size: 300,
  level: "M" as ErrorLevel,
}

export function BasicQr() {
  const [data, setData] = useState("https://github.com")
  const [style, setStyle] = useState(DEFAULTS)
  const { dark, light, size, level } = style
  const update = (patch: Partial<typeof DEFAULTS>) =>
    setStyle((current) => ({ ...current, ...patch }))

  const validColors = isHexColor(dark) && isHexColor(light)
  const spec = useMemo<QrSpec | null>(
    () =>
      data.trim() && validColors ? { data, dark, light, size, level } : null,
    [data, dark, light, size, level, validColors]
  )
  const qr = useQrCode(spec, "qrcode.png")
  const warning = validColors ? colorWarning(dark, light) : null

  const generate = () => {
    if (!data.trim()) {
      toast.warning("Nothing to encode", {
        description: "Enter a link or some text first.",
      })
    } else if (!validColors) {
      toast.warning("Check your colors", {
        description: "Use 6-digit hex colors, such as #7C4DFF.",
      })
    } else qr.generate()
  }

  return (
    <ToolLayout
      title="Text or link"
      description="Works for URLs, plain text, email addresses and phone numbers."
      onGenerate={generate}
      isGenerating={qr.isGenerating}
      preview={
        <QrPreview
          qr={qr}
          emptyIcon={QrCode}
          emptyTitle="Your QR code appears here"
          emptyDescription={
            data.trim()
              ? "Fix the color values to see it."
              : "Start typing and it updates by itself."
          }
        />
      }
    >
      <Field>
        <FieldLabel htmlFor="basic-data">Content</FieldLabel>
        <InputGroup>
          <InputGroupTextarea
            id="basic-data"
            value={data}
            onChange={(event) => setData(event.target.value)}
            placeholder="https://example.com"
            className="max-h-60 min-h-24"
          />
          <InputGroupAddon align="block-end">
            <InputGroupText className="ms-auto text-sm tabular-nums">
              {data.length} characters
            </InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Field>

      <div className="grid gap-7 sm:grid-cols-2 sm:gap-5">
        <ColorField
          id="basic-dark"
          label="Pattern color"
          value={dark}
          onChange={(value) => update({ dark: value })}
          presets={PATTERN_COLORS}
        />
        <ColorField
          id="basic-light"
          label="Background color"
          value={light}
          onChange={(value) => update({ light: value })}
          presets={BACKGROUND_COLORS}
        />
      </div>

      {warning && (
        <Alert variant="destructive" className="text-sm">
          <TriangleAlert />
          <AlertTitle>May be hard to scan</AlertTitle>
          <AlertDescription className="text-sm">{warning}</AlertDescription>
        </Alert>
      )}

      <Field>
        <div className="flex items-center justify-between">
          <FieldLabel id="basic-size">Size</FieldLabel>
          <span className="text-sm text-muted-foreground tabular-nums">
            {size} × {size} px
          </span>
        </div>
        <Slider
          aria-labelledby="basic-size"
          min={200}
          max={1000}
          step={20}
          value={[size]}
          onValueChange={(value) =>
            update({ size: Array.isArray(value) ? value[0] : (value as number) })
          }
        />
      </Field>

      <Field>
        <FieldLabel id="basic-level">Error correction</FieldLabel>
        <ToggleGroup
          aria-labelledby="basic-level"
          spacing={0}
          className="grid w-full grid-cols-4"
          value={[level]}
          onValueChange={([value]) =>
            value && update({ level: value as ErrorLevel })
          }
        >
          {LEVELS.map((item) => (
            <ToggleGroupItem
              key={item.value}
              value={item.value}
              className="px-1! max-sm:text-[13px]"
            >
              {item.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <FieldDescription>
          {LEVELS.find((item) => item.value === level)?.hint}
        </FieldDescription>
      </Field>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-my-2 self-start text-muted-foreground"
        onClick={() => {
          setStyle(DEFAULTS)
          toast.info("Style reset to defaults")
        }}
      >
        <RotateCcw data-icon="inline-start" />
        Reset style
      </Button>
    </ToolLayout>
  )
}
