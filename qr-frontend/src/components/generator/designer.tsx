import { type FormEvent, useMemo, useState } from "react"
import {
  SocialFields,
  TextFields,
  WifiFields,
  type WifiNetwork,
} from "@/components/generator/content-fields"
import { QrPreview } from "@/components/generator/qr-preview"
import { StyleFields } from "@/components/generator/style-fields"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { type QrAnimation, useQrCode } from "@/hooks/use-qr-code"
import { type Platform, PLATFORMS } from "@/lib/platforms"
import {
  CLASSIC_STYLE,
  type ErrorLevel,
  fileSlug,
  isStyleValid,
  type QrSpec,
  type QrStyle,
  wifiPayload,
} from "@/lib/qr"
import { toast } from "@/lib/toast"

type ContentType = "text" | "social" | "wifi"

const platformStyle = (platform: Platform): QrStyle => ({
  ...CLASSIC_STYLE,
  dark: platform.color,
})

/** `type` is null while another tool is shown; the last one is kept. */
export function Designer({ type: shownType }: { type: ContentType | null }) {
  const [type, setType] = useState<ContentType>(shownType ?? "text")
  if (shownType && shownType !== type) setType(shownType)

  const [name, setName] = useState("")
  const [text, setText] = useState("https://github.com")
  const [platform, setPlatform] = useState(PLATFORMS[0])
  const [username, setUsername] = useState("")
  const [network, setNetwork] = useState<WifiNetwork>({
    ssid: "",
    password: "",
    security: "WPA",
    hidden: false,
  })
  const [size, setSize] = useState(600)
  const [animation, setAnimation] = useState<QrAnimation>("tree")
  const [level, setLevel] = useState<ErrorLevel>("M")
  const [styles, setStyles] = useState<Record<ContentType, QrStyle>>({
    text: CLASSIC_STYLE,
    social: platformStyle(PLATFORMS[0]),
    wifi: CLASSIC_STYLE,
  })
  const style = styles[type]
  const updateStyle = (patch: Partial<QrStyle>) =>
    setStyles((all) => ({ ...all, [type]: { ...all[type], ...patch } }))

  let data: string
  let suggestedName: string
  let missing: string | null = null
  if (type === "text") {
    data = text
    suggestedName = "qr-code"
    if (!text.trim()) missing = "link or text"
  } else if (type === "social") {
    const handle = username.trim().replace(/^@/, "")
    data = `https://${platform.path}${handle}`
    suggestedName = `${platform.id}-${fileSlug(handle, "profile")}`
    if (!handle) missing = "username"
  } else {
    data = wifiPayload(network)
    suggestedName = `wifi-${fileSlug(network.ssid, "network")}`
    if (!network.ssid.trim()) missing = "network name"
    else if (network.security !== "nopass" && !network.password.trim()) {
      missing = "password"
    }
  }

  const spec = useMemo<QrSpec | null>(() => {
    if (missing || !isStyleValid(style)) return null
    if (type !== "social") return { ...style, data, size, level }
    return {
      ...style,
      data,
      size,
      // The logo covers part of the code, so use the strongest recovery.
      level: "H",
      logo: { svg: platform.logo, color: platform.color },
    }
  }, [missing, style, type, data, size, level, platform])
  const fileName = fileSlug(name, suggestedName)
  const qr = useQrCode(spec, fileName, animation)

  const generate = (event: FormEvent) => {
    event.preventDefault()
    if (missing) {
      toast.warning(`Missing ${missing}`, {
        description: `Enter the ${missing} to create the code.`,
      })
    } else if (!spec) {
      toast.warning("Check your colors", {
        description: "Use 6-digit hex colors, such as #F06A1D.",
      })
    } else qr.generate()
  }

  return (
    <form
      onSubmit={generate}
      noValidate
      className="grid flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_24rem] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_28rem]"
    >
      <div className="px-4 pt-6 sm:px-8 2xl:pb-6">
        <h2 className="mb-4 text-lg font-semibold">QR code information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field className={type === "text" ? "gap-2 sm:col-span-2" : "gap-2"}>
            <FieldLabel htmlFor="name" className="text-sm font-medium">
              File name
            </FieldLabel>
            <Input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={suggestedName}
              autoComplete="off"
            />
          </Field>
          {type === "text" && <TextFields text={text} onChange={setText} />}
          {type === "social" && (
            <SocialFields
              platform={platform}
              username={username}
              onPlatform={(next) => {
                setPlatform(next)
                updateStyle({
                  dark: next.color,
                  gradient: null,
                  cornerColor: null,
                })
              }}
              onUsername={setUsername}
            />
          )}
          {type === "wifi" && (
            <WifiFields
              network={network}
              onChange={(patch) => setNetwork({ ...network, ...patch })}
            />
          )}
        </div>
      </div>
      <div className="px-4 py-6 sm:px-8 lg:col-start-1 2xl:col-start-2 2xl:border-l">
        <StyleFields
          style={style}
          onChange={updateStyle}
          level={type === "social" ? undefined : level}
          onLevel={setLevel}
        />
      </div>

      <QrPreview
        qr={qr}
        spec={spec}
        name={fileName}
        size={size}
        onSize={setSize}
        animation={animation}
        onAnimation={(next) => {
          setAnimation(next)
          qr.replay(next)
        }}
        link={type === "social" && !missing ? data : undefined}
        hint={
          missing
            ? `Enter the ${missing} and your code appears here.`
            : "Fix the color values to see your code."
        }
      />
    </form>
  )
}
