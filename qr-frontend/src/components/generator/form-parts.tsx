import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { isHexColor } from "@/lib/qr"
import { cn } from "@/lib/utils"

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
              "size-7 cursor-pointer rounded-full ring-1 ring-black/15 transition-transform ring-inset hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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
      <FieldLabel htmlFor={id} className="text-sm font-medium">{label}</FieldLabel>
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
        <FieldError>Use a 6-digit hex color, such as #F06A1D.</FieldError>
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
