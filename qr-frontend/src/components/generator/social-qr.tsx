import { ExternalLink, UserRound } from "lucide-react"
import { useMemo, useState } from "react"
import { ToolLayout } from "@/components/generator/form-parts"
import { QrPreview } from "@/components/generator/qr-preview"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useQrCode } from "@/hooks/use-qr-code"
import { PLATFORMS } from "@/lib/platforms"
import { fileSlug, type QrSpec } from "@/lib/qr"
import { toast } from "@/lib/toast"

export function SocialQr() {
  const [platformId, setPlatformId] = useState("instagram")
  const [username, setUsername] = useState("")
  const platform = PLATFORMS.find((item) => item.id === platformId)!
  const handle = username.trim().replace(/^@/, "")
  const url = `https://${platform.path}${handle}`

  const spec = useMemo<QrSpec | null>(
    () =>
      handle
        ? {
            data: url,
            dark: platform.color,
            light: "#ffffff",
            size: 600,
            // The logo covers part of the code, so use the strongest recovery.
            level: "H",
            logo: { svg: platform.logo, color: platform.color },
          }
        : null,
    [handle, url, platform]
  )
  const qr = useQrCode(spec, `${platform.id}-${fileSlug(handle)}-qrcode.png`)

  const generate = () => {
    if (handle) qr.generate()
    else {
      toast.warning("Username missing", {
        description: `Enter your ${platform.name} username first.`,
      })
    }
  }

  return (
    <ToolLayout
      title="Social profile"
      description="A code in the platform's color, with its logo in the middle."
      onGenerate={generate}
      isGenerating={qr.isGenerating}
      preview={
        <QrPreview
          qr={qr}
          emptyIcon={UserRound}
          emptyTitle="Add your username"
          emptyDescription={`Your ${platform.name} code appears here as you type.`}
        >
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <span className="truncate">{url}</span>
            <ExternalLink className="size-4 shrink-0" aria-hidden />
          </a>
        </QrPreview>
      }
    >
      <Field>
        <FieldLabel id="social-platform">Platform</FieldLabel>
        <ToggleGroup
          aria-labelledby="social-platform"
          variant="outline"
          className="grid w-full grid-cols-2 sm:grid-cols-3"
          value={[platformId]}
          onValueChange={([value]) => value && setPlatformId(value)}
        >
          {PLATFORMS.map(({ id, name, icon: Icon }) => (
            <ToggleGroupItem
              key={id}
              value={id}
              className="h-12 justify-start gap-3 aria-pressed:border-primary"
            >
              <Icon className="size-5" aria-hidden />
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>

      <Field>
        <FieldLabel htmlFor="social-username">Username</FieldLabel>
        <InputGroup>
          <InputGroupAddon className="max-sm:text-sm">
            {platform.path}
          </InputGroupAddon>
          <InputGroupInput
            id="social-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder={platform.placeholder}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
        </InputGroup>
        <FieldDescription>
          Check the link under the preview before you print it.
        </FieldDescription>
      </Field>
    </ToolLayout>
  )
}
