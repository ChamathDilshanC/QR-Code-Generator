import { Grid3X3, QrCode, Share2, Wifi } from "lucide-react"

export const TOOLS = [
  { id: "basic", name: "Basic", icon: QrCode },
  { id: "social", name: "Social", icon: Share2 },
  { id: "wifi", name: "WiFi", icon: Wifi },
  { id: "bulk", name: "Bulk", icon: Grid3X3 },
] as const

export type ToolId = (typeof TOOLS)[number]["id"]
