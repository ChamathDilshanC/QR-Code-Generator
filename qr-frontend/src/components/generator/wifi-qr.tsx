import { Eye, EyeOff, Lock, Wifi } from "lucide-react"
import { useMemo, useState } from "react"
import { ToolLayout } from "@/components/generator/form-parts"
import { QrPreview } from "@/components/generator/qr-preview"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useQrCode } from "@/hooks/use-qr-code"
import { fileSlug, type QrSpec, wifiPayload } from "@/lib/qr"
import { toast } from "@/lib/toast"

const SECURITY = [
  {
    value: "WPA",
    label: "WPA/WPA2",
    hint: "The standard for home and office networks.",
  },
  { value: "WEP", label: "WEP", hint: "Legacy security. Not recommended." },
  { value: "nopass", label: "Open", hint: "A public network without a password." },
]

export function WifiQr() {
  const [ssid, setSsid] = useState("")
  const [password, setPassword] = useState("")
  const [security, setSecurity] = useState("WPA")
  const [hidden, setHidden] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const secured = security !== "nopass"
  const selected = SECURITY.find((item) => item.value === security)!
  const missing = !ssid.trim()
    ? "network name"
    : secured && !password.trim()
      ? "password"
      : null

  const spec = useMemo<QrSpec | null>(
    () =>
      missing
        ? null
        : {
            data: wifiPayload({ ssid, password, security, hidden }),
            dark: "#000000",
            light: "#ffffff",
            size: 600,
            level: "M",
          },
    [missing, ssid, password, security, hidden]
  )
  const qr = useQrCode(spec, `wifi-${fileSlug(ssid, "network")}-qrcode.png`)

  const generate = () => {
    if (!missing) qr.generate()
    else {
      toast.warning(`Missing ${missing}`, {
        description: `Enter the ${missing} to create the code.`,
      })
    }
  }

  const details = [
    ["Network", ssid],
    ["Security", selected.label],
    ["Hidden", hidden ? "Yes" : "No"],
  ]

  return (
    <ToolLayout
      title="WiFi network"
      description="Guests scan the code and connect without typing a password."
      onGenerate={generate}
      isGenerating={qr.isGenerating}
      preview={
        <QrPreview
          qr={qr}
          emptyIcon={Wifi}
          emptyTitle={`Add your ${missing ?? "network"}`}
          emptyDescription="Everything stays in your browser. Nothing is uploaded."
        >
          <dl className="grid gap-2 text-sm">
            {details.map(([term, value]) => (
              <div key={term} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="truncate">{value}</dd>
              </div>
            ))}
          </dl>
        </QrPreview>
      }
    >
      <Field>
        <FieldLabel htmlFor="wifi-ssid">Network name (SSID)</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <Wifi />
          </InputGroupAddon>
          <InputGroupInput
            id="wifi-ssid"
            value={ssid}
            onChange={(event) => setSsid(event.target.value)}
            placeholder="My home WiFi"
            autoComplete="off"
            spellCheck={false}
          />
        </InputGroup>
      </Field>

      <Field>
        <FieldLabel id="wifi-security">Security</FieldLabel>
        <ToggleGroup
          aria-labelledby="wifi-security"
          spacing={0}
          className="grid w-full grid-cols-3"
          value={[security]}
          onValueChange={([value]) => value && setSecurity(value)}
        >
          {SECURITY.map((item) => (
            <ToggleGroupItem key={item.value} value={item.value}>
              {item.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <FieldDescription>{selected.hint}</FieldDescription>
      </Field>

      {secured && (
        <Field>
          <FieldLabel htmlFor="wifi-password">Password</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Lock />
            </InputGroupAddon>
            <InputGroupInput
              id="wifi-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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

      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="wifi-hidden">Hidden network</FieldLabel>
          <FieldDescription>
            Turn on if the network name is not broadcast.
          </FieldDescription>
        </FieldContent>
        <Switch id="wifi-hidden" checked={hidden} onCheckedChange={setHidden} />
      </Field>
    </ToolLayout>
  )
}
