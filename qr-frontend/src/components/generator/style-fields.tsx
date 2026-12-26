import { ChevronRight, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { ColorField } from "@/components/generator/form-parts"
import { QrImage } from "@/components/qr-image"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Field, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  type Corners,
  type ErrorLevel,
  isStyleValid,
  colorWarning,
  type Matrix,
  type QrStyle,
} from "@/lib/qr"
import { TEMPLATES } from "@/lib/templates"

const MATRICES: { value: Matrix; label: string }[] = [
  { value: "smooth", label: "Smooth" },
  { value: "square", label: "Square" },
  { value: "rounded", label: "Rounded" },
  { value: "dots", label: "Dots" },
]

const CORNERS: { value: Corners; label: string }[] = [
  { value: "rounded", label: "Rounded" },
  { value: "square", label: "Square" },
  { value: "circle", label: "Circle" },
]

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
  { value: "#ffedd5", name: "Peach" },
]

/** Row of pictures to pick from. */
function PictureChoice({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string
  options: { name: string; style: QrStyle }[]
  selected?: string
  onSelect: (index: number) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-m-1 flex gap-3 p-1 pb-2 max-sm:overflow-x-auto sm:flex-wrap"
    >
      {options.map(({ name, style }, index) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === selected}
          onClick={() => onSelect(index)}
          className="group w-24 shrink-0 cursor-pointer sm:max-w-28 sm:min-w-20 sm:flex-1 rounded-lg border bg-card p-2 text-sm text-muted-foreground transition-colors outline-none hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:text-foreground"
        >
          <QrImage
            style={style}
            className="w-full rounded-md border border-transparent group-aria-pressed:border-brand"
          />
          <span className="mt-1.5 block">{name}</span>
        </button>
      ))}
    </div>
  )
}

function Section({
  title,
  open,
  children,
}: {
  title: string
  /** Starts open. */
  open?: boolean
  children: ReactNode
}) {
  return (
    <details open={open} className="group/section border-t">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-md py-3 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronRight
          className="size-4 text-muted-foreground transition-transform group-open/section:rotate-90"
          aria-hidden
        />
      </summary>
      <div className="pt-1 pb-5">{children}</div>
    </details>
  )
}

export function StyleFields({
  style,
  onChange,
  level,
  onLevel,
}: {
  style: QrStyle
  onChange: (patch: Partial<QrStyle>) => void
  /** Left out when the logo needs a fixed level. */
  level?: ErrorLevel
  onLevel: (level: ErrorLevel) => void
}) {
  const template = TEMPLATES.find((item) =>
    (Object.keys(item.style) as (keyof QrStyle)[]).every(
      (key) => item.style[key] === style[key]
    )
  )
  // Pictures keep the last valid colors while a hex value is being typed.
  const pictured = isStyleValid(style) ? style : TEMPLATES[0].style
  const warning = isStyleValid(style) ? colorWarning(style) : null

  const optionalColor = (
    key: "gradient" | "cornerColor",
    label: string,
    color: string
  ) => {
    const value = style[key]
    return (
      <div className="flex flex-col gap-4">
        <Field orientation="horizontal">
          <FieldLabel htmlFor={`${key}-on`} className="flex-1 text-sm font-medium">
            {label}
          </FieldLabel>
          <Switch
            id={`${key}-on`}
            checked={value !== null}
            onCheckedChange={(on) => onChange({ [key]: on ? color : null })}
          />
        </Field>
        {value !== null && (
          <ColorField
            id={key}
            label={key === "gradient" ? "Fades to" : "Corner color"}
            value={value}
            onChange={(next) => onChange({ [key]: next })}
            presets={PATTERN_COLORS}
          />
        )}
      </div>
    )
  }

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">Templates</h2>
      <div className="mb-4">
        <PictureChoice
          label="Templates"
          options={TEMPLATES}
          selected={template?.name}
          onSelect={(index) => onChange(TEMPLATES[index].style)}
        />
      </div>

      {warning && (
        <Alert variant="destructive" className="mb-4 text-sm">
          <TriangleAlert />
          <AlertTitle>May be hard to scan</AlertTitle>
          <AlertDescription className="text-sm">{warning}</AlertDescription>
        </Alert>
      )}

      <Section title="Colors" open>
        <div className="grid items-start gap-6 sm:grid-cols-2">
          <ColorField
            id="dark"
            label="Pattern color"
            value={style.dark}
            onChange={(dark) => onChange({ dark })}
            presets={PATTERN_COLORS}
          />
          <ColorField
            id="light"
            label="Background color"
            value={style.light}
            onChange={(light) => onChange({ light })}
            presets={BACKGROUND_COLORS}
          />
          {optionalColor("gradient", "Gradient", "#dc2626")}
          {optionalColor("cornerColor", "Separate corner color", "#000000")}
        </div>
      </Section>

      <Section title="Corner style">
        <PictureChoice
          label="Corner style"
          options={CORNERS.map(({ value, label }) => ({
            name: label,
            style: { ...pictured, corners: value },
          }))}
          selected={CORNERS.find(({ value }) => value === style.corners)?.label}
          onSelect={(index) => onChange({ corners: CORNERS[index].value })}
        />
      </Section>

      <Section title="Matrix style">
        <PictureChoice
          label="Matrix style"
          options={MATRICES.map(({ value, label }) => ({
            name: label,
            style: { ...pictured, matrix: value },
          }))}
          selected={MATRICES.find(({ value }) => value === style.matrix)?.label}
          onSelect={(index) => onChange({ matrix: MATRICES[index].value })}
        />
      </Section>

      {level && (
        <Section title="Error correction">
          <ToggleGroup
            aria-label="Error correction"
            spacing={0}
            className="grid w-full grid-cols-4"
            value={[level]}
            onValueChange={([value]) => value && onLevel(value as ErrorLevel)}
          >
            {LEVELS.map(({ value, label }) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="px-1! max-sm:text-[13px]"
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="mt-3 text-sm text-muted-foreground">
            {LEVELS.find(({ value }) => value === level)?.hint}
          </p>
        </Section>
      )}
    </div>
  )
}
