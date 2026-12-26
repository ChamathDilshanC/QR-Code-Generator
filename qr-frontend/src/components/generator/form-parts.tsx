import { Sparkles } from "lucide-react"
import type { FormEvent, ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { isHexColor } from "@/lib/qr"
import { cn } from "@/lib/utils"

/** Two columns: the form on the left, the preview on the right. */
export function ToolLayout({
  title,
  description,
  onGenerate,
  isGenerating,
  preview,
  children,
}: {
  title: string
  description: string
  onGenerate: () => void
  isGenerating: boolean
  preview: ReactNode
  children: ReactNode
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onGenerate()
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} noValidate>
            <FieldGroup>
              {children}
              <Button type="submit" block size="lg" disabled={isGenerating}>
                {isGenerating ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <Sparkles data-icon="inline-start" />
                )}
                {isGenerating ? "Generating" : "Generate QR code"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      {preview}
    </div>
  )
}

export function Swatches({
  colors,
  value,
  onChange,
  label,
}: {
  colors: { value: string; name: string }[]
  value: string
  onChange: (color: string) => void
  label: string
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {colors.map((color) => {
        const selected = color.value === value.toLowerCase()
        return (
          <button
            key={color.value}
            type="button"
            title={color.name}
            aria-label={color.name}
            aria-pressed={selected}
            onClick={() => onChange(color.value)}
            style={{ backgroundColor: color.value }}
            className={cn(
              "size-7 cursor-pointer rounded-full ring-1 ring-white/20 transition-transform ring-inset hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              selected && "outline-2 outline-offset-2 outline-foreground"
            )}
          />
        )
      })}
    </div>
  )
}

export function ColorField({
  id,
  label,
  value,
  onChange,
  presets,
}: {
  id: string
  label: string
  value: string
  onChange: (color: string) => void
  presets: { value: string; name: string }[]
}) {
  const valid = isHexColor(value)
  return (
    <Field data-invalid={!valid || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupAddon>
          <input
            type="color"
            aria-label={`${label} picker`}
            value={valid ? value : "#000000"}
            onChange={(event) => onChange(event.target.value)}
            className="color-well"
          />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value.trim())}
          aria-invalid={!valid}
          spellCheck={false}
          autoComplete="off"
          className="uppercase tabular-nums"
        />
      </InputGroup>
      {!valid && (
        <FieldError>Use a 6-digit hex color, such as #7C4DFF.</FieldError>
      )}
      <Swatches
        colors={presets}
        value={value}
        onChange={onChange}
        label={`${label} presets`}
      />
    </Field>
  )
}
