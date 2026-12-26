import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { type Platform, PLATFORMS } from "@/lib/platforms"

const SECURITY = [
  { value: "WPA", label: "WPA/WPA2" },
  { value: "WEP", label: "WEP" },
  { value: "nopass", label: "Open, no password" },
]

export function LabeledSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <Field className="gap-2">
      <FieldLabel htmlFor={id} className="text-sm font-medium">
        {label}
      </FieldLabel>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => next && onChange(next)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

export function TextFields({
  text,
  onChange,
}: {
  text: string
  onChange: (text: string) => void
}) {
  return (
    <Field className="gap-2 sm:col-span-2">
      <FieldLabel htmlFor="text" className="text-sm font-medium">
        Link or text
      </FieldLabel>
      <Textarea
        id="text"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        placeholder="https://example.com"
        className="max-h-60 min-h-24 2xl:min-h-40 border-border bg-card"
      />
    </Field>
  )
}

export function SocialFields({
  platform,
  username,
  onPlatform,
  onUsername,
}: {
  platform: Platform
  username: string
  onPlatform: (platform: Platform) => void
  onUsername: (username: string) => void
}) {
  return (
    <>
      <LabeledSelect
        id="platform"
        label="Platform"
        value={platform.id}
        onChange={(id) =>
          onPlatform(PLATFORMS.find((item) => item.id === id)!)
        }
        options={PLATFORMS.map(({ id, name }) => ({ value: id, label: name }))}
      />
      <Field className="gap-2 sm:col-span-2">
        <FieldLabel htmlFor="username" className="text-sm font-medium">
          Username
        </FieldLabel>
        <InputGroup>
          <InputGroupAddon className="max-sm:text-sm">
            {platform.path}
          </InputGroupAddon>
          <InputGroupInput
            id="username"
            value={username}
            onChange={(event) => onUsername(event.target.value)}
            placeholder={platform.placeholder}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
        </InputGroup>
      </Field>
    </>
  )
}

export interface WifiNetwork {
  ssid: string
  password: string
  security: string
  hidden: boolean
}

export function WifiFields({
  network,
  onChange,
}: {
  network: WifiNetwork
  onChange: (patch: Partial<WifiNetwork>) => void
}) {
  const [showPassword, setShowPassword] = useState(false)
  return (
    <>
      <LabeledSelect
        id="security"
        label="Security"
        value={network.security}
        onChange={(security) => onChange({ security })}
        options={SECURITY}
      />
      <Field className="gap-2">
        <FieldLabel htmlFor="ssid" className="text-sm font-medium">
          Network name (SSID)
        </FieldLabel>
        <Input
          id="ssid"
          value={network.ssid}
          onChange={(event) => onChange({ ssid: event.target.value })}
          placeholder="My home WiFi"
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      {network.security !== "nopass" && (
        <Field className="gap-2">
          <FieldLabel htmlFor="password" className="text-sm font-medium">
            Password
          </FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="password"
              type={showPassword ? "text" : "password"}
              value={network.password}
              onChange={(event) => onChange({ password: event.target.value })}
              placeholder="WiFi password"
              autoComplete="off"
              spellCheck={false}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Field>
      )}
      <Field orientation="horizontal" className="sm:col-span-2">
        <FieldLabel htmlFor="hidden" className="flex-1 text-sm font-medium">
          Hidden network
        </FieldLabel>
        <Switch
          id="hidden"
          checked={network.hidden}
          onCheckedChange={(hidden) => onChange({ hidden })}
        />
      </Field>
    </>
  )
}
